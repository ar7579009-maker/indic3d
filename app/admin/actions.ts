'use server';
import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { CATEGORIES, slugify, sketchfabUid, today, TYPES, type Reuse } from '@/lib/catalogue';
import { removeStored } from '@/lib/files';
import { PREVIEW_BUCKET } from '@/lib/private-files';
import { supabaseEnv } from '@/lib/supabase/env';
import { lookupSketchfab, mergeSketchfab } from '@/lib/sketchfab';
import { isOwner, requireAdmin, requireOwner, serverClient } from '@/lib/supabase/server';

export type FormState = { error: string; values?: Record<string, string>; n: number };

function isReuse(value: string): value is Reuse {
  return value === 'commercial' || value === 'noncommercial' || value === 'none' || value === 'unknown';
}

function refreshSite() {
  updateTag('assets');
  revalidatePath('/', 'layout');
}

export async function signIn(prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get('email') ?? '').trim();
  const db = await serverClient();
  const { error } = await db.auth.signInWithPassword({ email, password: String(form.get('password') ?? '') });
  if (error) return { error: 'Wrong email or password.', values: { email }, n: prev.n + 1 };
  redirect('/admin');
}

export async function signOut() {
  const db = await serverClient();
  await db.auth.signOut();
  redirect('/admin/login');
}

export async function saveAsset(prev: FormState, form: FormData): Promise<FormState> {
  const db = await requireAdmin();
  const owner = await isOwner(db);
  const values = Object.fromEntries(
    [...form.entries()].filter(([k]) => !k.startsWith('$')).map(([k, v]) => [k, String(v)]),
  );
  const text = (k: string) => (values[k] ?? '').trim();
  const fail = (error: string) => ({ error, values, n: prev.n + 1 });

  const id = Number(text('id')) || null;
  const title = text('title');
  const source_url = text('source_url');
  if (!title || title.length > 200) return fail('Add a title of up to 200 characters.');

  let host = '';
  if (source_url) try {
    const parsed = new URL(source_url);
    if (!/^https?:$/.test(parsed.protocol)) throw new Error();
    host = parsed.hostname.replace(/^www\./, '');
  } catch {
    return fail('The source link must be a full web address starting with https://');
  }

  const category = text('category');
  const type = text('type');
  if (!CATEGORIES.some(([c]) => c === category)) return fail('Choose a category.');
  if (!TYPES.some(([t]) => t === type)) return fail('Choose a type.');

  const images = text('images').split(/\s+/).filter(Boolean);
  if (images.some((u) => !u.startsWith('https://'))) return fail('Each image link must start with https://');
  const image_alts = text('image_alts') ? text('image_alts').split(/\r?\n/).map((alt) => alt.trim()) : [];
  if (image_alts.length > images.length || image_alts.some((alt) => alt.length > 300)) {
    return fail('Add at most one description of up to 300 characters per preview image.');
  }

  const reuseValue = text('reuse') || 'unknown';
  if (!isReuse(reuseValue)) return fail('Choose a valid reuse status.');
  const reuse = reuseValue;
  const licence_url = text('licence_url');
  if (licence_url && !/^https:\/\//i.test(licence_url)) return fail('The licence link must start with https://');
  const checkedDate = text('licence_checked_on');
  if (owner && checkedDate && (checkedDate > today() || Number.isNaN(Date.parse(`${checkedDate}T00:00:00Z`))
      || new Date(`${checkedDate}T00:00:00Z`).toISOString().slice(0, 10) !== checkedDate)) {
    return fail('Choose a valid licence check date that is not in the future.');
  }
  const booleanValue = (value: string): boolean | null => value === 'yes' ? true : value === 'no' ? false : null;

  const row = {
    title, source_url, category, type, images,
    image_alts,
    source: text('source') || (sketchfabUid(source_url) ? 'Sketchfab' : host || 'Indic3D'),
    creator: text('creator'),
    description: text('description'),
    keywords: text('keywords'),
    note: text('note'),
    licence: text('licence') || 'See source',
    licence_url,
    reuse,
    attribution: text('attribution'),
    licence_checked_on: owner ? checkedDate || null : null,
    formats: text('formats') || 'See source',
    file_size: text('file_size'),
    texture_res: text('texture_res'),
    units: text('units'),
    rigged: booleanValue(text('rigged')),
    animated: booleanValue(text('animated')),
    is_free: values.is_free === 'on',
    published: owner && values.published === 'on',
    position: Math.trunc(Number(text('position'))) || 0,
  };
  if (!owner && id) {
    const { data: current, error } = await db.from('assets')
      .select('title,source,source_url,creator,licence,licence_url,reuse,attribution,licence_checked_on')
      .eq('id', id).maybeSingle();
    if (error) return fail(`Could not check the existing licence details: ${error.message}`);
    if (!current) return fail('Asset not found.');
    const unchanged = ['title', 'source', 'source_url', 'creator', 'licence', 'licence_url', 'reuse', 'attribution']
      .every((key) => current[key as keyof typeof current] === row[key as keyof typeof row]);
    row.licence_checked_on = unchanged ? current.licence_checked_on : null;
  }
  // Look Sketchfab up once, when a listing is first added.
  if (!id) {
    const found = await lookupSketchfab(source_url);
    if (found) {
      Object.assign(row, mergeSketchfab(row, found, today()).fields);
      if (!owner) row.licence_checked_on = null;
    }
  }

  let newId = 0;
  if (id) {
    const { data, error } = await db.from('assets').update(row).eq('id', id).select('id');
    if (error || !data?.length) return fail(`Not saved: ${error?.message ?? (owner ? 'asset not found' : 'only an owner can edit a live asset')}`);
  } else {
    // The address of the page comes from the title; add -2, -3… if it is taken.
    const base = slugify(title);
    for (let i = 1; ; i++) {
      const { data, error } = await db.from('assets').insert({ ...row, slug: i === 1 ? base : `${base}-${i}` }).select('id').single();
      if (!error) { newId = data.id; break; }
      if (error.code !== '23505' || i >= 20) return fail(`Not saved: ${error.message}`);
    }
  }
  refreshSite();
  redirect(newId ? `/admin/edit/${newId}?new=1` : '/admin?done=saved');
}

export async function deleteAsset(form: FormData) {
  const db = await requireOwner();
  const id = Number(form.get('id'));
  const { data: files, error: filesError } = await db.from('asset_files').select('*').eq('asset_id', id);
  if (filesError && filesError.code !== 'PGRST205' && filesError.code !== '42P01') {
    throw new Error(`Could not check the asset's private files: ${filesError.message}`);
  }
  if (files?.length) await removeStored(db, files);
  const { data: asset } = await db.from('assets').select('images').eq('id', id).maybeSingle();
  const { error } = await db.from('assets').delete().eq('id', id);
  if (error) throw new Error(error.message);

  // Take down uploaded preview images too, unless another listing shows the same one.
  const prefix = `${supabaseEnv().url}/storage/v1/object/public/${PREVIEW_BUCKET}/`;
  for (const url of (asset?.images ?? []) as string[]) {
    if (!url.startsWith(prefix)) continue;
    const { data: used } = await db.from('assets').select('id').contains('images', [url]).limit(1);
    if (!used?.length) await db.storage.from(PREVIEW_BUCKET).remove([url.slice(prefix.length)]);
  }
  refreshSite();
  redirect('/admin?done=deleted');
}

export async function refreshFromSketchfab() {
  const db = await requireOwner();
  const { data, error } = await db.from('assets').select(
    'id,title,source_url,creator,licence,licence_url,reuse,attribution,licence_checked_on,formats,animated,is_free',
  );
  if (error) throw new Error(error.message);
  const todo = data.filter((a) => sketchfabUid(a.source_url));
  let checked = 0;
  for (let i = 0; i < todo.length; i += 6) {
    await Promise.all(todo.slice(i, i + 6).map(async (a) => {
      const found = await lookupSketchfab(a.source_url);
      if (!found) return;
      const next = mergeSketchfab(a, found, today()).fields;
      const { error: failed } = await db.from('assets').update(next).eq('id', a.id);
      if (!failed) checked++;
    }));
  }
  refreshSite();
  redirect(`/admin?done=sketchfab&checked=${checked}&of=${todo.length}`);
}

export async function deleteRequest(form: FormData) {
  const db = await requireOwner();
  const { error } = await db.from('asset_requests').delete().eq('id', Number(form.get('id')));
  if (error) throw new Error(error.message);
  revalidatePath('/admin/requests');
}

export async function setTeamMember(form: FormData) {
  const db = await requireOwner();
  const { error } = await db.rpc('set_team_member', {
    member_email: String(form.get('email') ?? ''),
    member_role: String(form.get('role') ?? ''),
  });
  redirect(`/admin/team?${error ? `error=${encodeURIComponent(error.message)}` : 'done=1'}`);
}
