import { createClient } from '@supabase/supabase-js';
import { supabaseEnv } from './supabase/env';
import type { Asset } from './catalogue';

/** Public, signed-out reads. Cached for five minutes and cleared when you save in /admin. */
function reader() {
  const { url, key } = supabaseEnv();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, next: { revalidate: 300, tags: ['assets'] } }),
    },
  });
}

export async function getAssets(): Promise<Asset[]> {
  const { data, error } = await reader()
    .from('assets').select('*').eq('published', true).order('position').order('id');
  if (error) throw new Error(`Could not load assets: ${error.message}`);
  return data as Asset[];
}

export async function getPublicAssetFiles(assetId: number) {
  const { data, error } = await reader()
    .from('asset_files')
    .select('id,file_name')
    .eq('asset_id', assetId)
    .order('created_at');
  if (error) throw new Error(`Could not load public asset files: ${error.message}`);
  return data ?? [];
}
