import { createClient } from '@supabase/supabase-js';
import { supabaseEnv } from './supabase/env';
import { isPublicListing, toCard, type Asset, type CardData, type Collection } from './catalogue';
import { SPIN_BUCKET, SPIN_FILE, SPIN_SIGNED_URL_TTL_SECONDS } from './private-files';

/** Public, signed-out reads. Cached for a day and cleared when you save in /admin. */
function reader(tag: 'assets' | 'settings' = 'assets') {
  const { url, key } = supabaseEnv();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, next: { revalidate: 86400, tags: [tag] } }),
    },
  });
}

const CARD_FIELDS = 'id,slug,title,type,category,source,source_url,is_free,licence,images,reuse,licence_checked_on,keywords,description';

/** Supabase returns at most 1000 rows per request, so read in pages until one comes back empty. */
async function allPublished<T>(fields: string): Promise<T[]> {
  const db = reader();
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await db
      .from('assets').select(fields).eq('published', true).order('position').order('id')
      .range(rows.length, rows.length + 999);
    if (error) throw new Error(`Could not load assets: ${error.message}`);
    if (!data.length) return rows;
    rows.push(...(data as unknown as T[]));
  }
}

async function allPublic<T extends Pick<Asset, 'images' | 'reuse' | 'licence_checked_on'>>(fields: string): Promise<T[]> {
  return (await allPublished<T>(fields)).filter(isPublicListing);
}

export const getCards = async (): Promise<CardData[]> =>
  (await allPublic<Asset>(CARD_FIELDS)).map(toCard);

export const getSlugs = () =>
  allPublic<Pick<Asset, 'slug' | 'images' | 'reuse' | 'licence_checked_on'>>('slug,images,reuse,licence_checked_on');

export const getAssets = () => allPublic<Asset>('*');

export async function getAsset(slug: string): Promise<Asset | null> {
  const { data, error } = await reader()
    .from('assets').select('*').eq('published', true).eq('slug', slug).maybeSingle();
  if (error) throw new Error(`Could not load the asset: ${error.message}`);
  const asset = data as Asset | null;
  return asset && isPublicListing(asset) ? asset : null;
}

export async function getRelated(asset: Asset): Promise<CardData[]> {
  const { data, error } = await reader()
    .from('assets').select(CARD_FIELDS).eq('published', true)
    .eq('category', asset.category).eq('type', asset.type).neq('id', asset.id)
    .order('position').order('id').limit(4);
  if (error) throw new Error(`Could not load related assets: ${error.message}`);
  return (data as unknown as Asset[]).filter(isPublicListing).map(toCard);
}

export async function getPublicAssetFiles(assetId: number) {
  const { data, error } = await reader()
    .from('asset_files')
    .select('id,file_name,size_bytes')
    .eq('asset_id', assetId)
    .eq('is_public', true)
    .order('created_at');
  if (error) throw new Error(`Could not load public asset files: ${error.message}`);
  return data ?? [];
}

export async function getCollections(): Promise<Collection[]> {
  const { data, error } = await reader()
    .from('collections').select('id,slug,title,description,collection_items(asset_id,position)')
    .eq('published', true).order('position').order('id');
  if (error) {
    if (error.code === 'PGRST205' || error.code === '42P01') return [];
    throw new Error(`Could not load collections: ${error.message}`);
  }
  const assets = new Map((await getAssets()).map((asset) => [asset.id, asset]));
  return data
    .map(({ collection_items: items, ...collection }) => ({
      ...collection,
      assets: [...items].sort((a, b) => a.position - b.position)
        .flatMap((item) => {
          const asset = assets.get(item.asset_id);
          return asset ? [toCard(asset)] : [];
        }),
    }))
    .filter((collection) => collection.assets.length > 0);
}

export type Settings = {
  contact_name: string;
  contact_email: string;
  analytics_token: string;
  uploads_open: boolean;
};

export async function getSettings(): Promise<Settings> {
  const { data, error } = await reader('settings')
    .from('site_settings').select('contact_name,contact_email,analytics_token,uploads_open').maybeSingle();
  if (error && error.code !== 'PGRST205' && error.code !== '42P01') {
    throw new Error(`Could not load site settings: ${error.message}`);
  }
  return data ?? { contact_name: '', contact_email: '', analytics_token: '', uploads_open: false };
}

/** The uploaded 360° view of an asset, or undefined if it has none. */
export async function getSpin(assetId: number) {
  const bucket = reader().storage.from(SPIN_BUCKET);
  const { data, error } = await bucket.list(String(assetId), { limit: 100 });
  if (error) throw new Error(`Could not check for a 360° view: ${error.message}`);
  const file = data?.find((item) => item.name === SPIN_FILE);
  if (!file) return undefined;
  const { data: signed, error: signError } = await bucket.createSignedUrl(
    `${assetId}/${SPIN_FILE}`,
    SPIN_SIGNED_URL_TTL_SECONDS,
  );
  if (signError) throw new Error(`Could not sign the 360° view URL: ${signError.message}`);
  return signed.signedUrl;
}
