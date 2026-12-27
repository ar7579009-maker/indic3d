'use server';
import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { CATEGORIES, slugify, sketchfabUid, TYPES } from '@/lib/catalogue';
import { PRIVATE_FILES_BUCKET } from '@/lib/private-files';
import { lookupSketchfab, mergeSketchfab } from '@/lib/sketchfab';
import { requireAdmin, serverClient } from '@/lib/supabase/server';

export type FormState = { error: string; values?: Record<string, string>; n: number };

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
  const values = Object.fromEntries(
    [...form.entries()].filter(([k]) => !k.startsWith('$')).map(([k, v]) => [k, String(v)]),
  );
  const text = (k: string) => (values[k] ?? '').trim();
  const fail = (error: string) => ({ error, values, n: prev.n + 1 });

  const id = Number(text('id')) || null;
  const title = text('title');
  const source_url = text('source_url');
  if (!title || title.length > 200) return fail('Add a title of up to 200 characters.');

  let host: string;
  try {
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

  const row = {
    title, source_url, category, type, images,
    source: text('source') || (sketchfabUid(source_url) ? 'Sketchfab' : host),
    creator: text('creator'),
    description: text('description'),
    keywords: text('keywords'),
    note: text('note'),
    licence: text('licence') || 'See source',
    formats: text('formats') || 'See source',
    is_free: values.is_free === 'on',
    published: values.published === 'on',
    position: Math.trunc(Number(text('position'))) || 0,
  };
  // Look Sketchfab up once, when a listing is first added.
  if (!id) {
    const found = await lookupSketchfab(source_url);
    if (found) Object.assign(row, mergeSketchfab(row, found));
  }

  if (id) {
    const { data, error } = await db.from('assets').update(row).eq('id', id).select('id');
    if (error || !data?.length) return fail(`Not saved: ${error?.message ?? 'asset not found'}`);
  } else {
    // The address of the page comes from the title; add -2, -3… if it is taken.
    const base = slugify(title);
    for (let i = 1; ; i++) {
      const { error } = await db.from('assets').insert({ ...row, slug: i === 1 ? base : `${base}-${i}` });
      if (!error) break;
      if (error.code !== '23505' || i >= 20) return fail(`Not saved: ${error.message}`);
    }
  }
  refreshSite();
  redirect('/admin?done=saved');
}

export async function deleteAsset(form: FormData) {
  const db = await requireAdmin();
  const id = Number(form.get('id'));
  const { data: files, error: filesError } = await db.from('asset_files').select('object_key').eq('asset_id', id);
  if (filesError && filesError.code !== 'PGRST205' && filesError.code !== '42P01') {
    throw new Error(`Could not check the asset's private files: ${filesError.message}`);
  }
  if (files?.length) {
    const { error: storageError } = await db.storage
      .from(PRIVATE_FILES_BUCKET)
      .remove(files.map((file) => file.object_key));
    if (storageError) throw new Error(`Could not delete the asset's private files: ${storageError.message}`);
  }
  const { error } = await db.from('assets').delete().eq('id', id);
  if (error) throw new Error(error.message);
  refreshSite();
  redirect('/admin?done=deleted');
}

export async function refreshFromSketchfab() {
  const db = await requireAdmin();
  const { data, error } = await db.from('assets').select('id,source_url,creator,licence,is_free');
  if (error) throw new Error(error.message);
  const todo = data.filter((a) => sketchfabUid(a.source_url));
  let checked = 0;
  for (let i = 0; i < todo.length; i += 6) {
    await Promise.all(todo.slice(i, i + 6).map(async (a) => {
      const found = await lookupSketchfab(a.source_url);
      if (!found) return;
      const next = mergeSketchfab(a, found);
      const { error: failed } = await db.from('assets').update(next).eq('id', a.id);
      if (!failed) checked++;
    }));
  }
  refreshSite();
  redirect(`/admin?done=sketchfab&checked=${checked}&of=${todo.length}`);
}

export async function deleteRequest(form: FormData) {
  const db = await requireAdmin();
  const { error } = await db.from('asset_requests').delete().eq('id', Number(form.get('id')));
  if (error) throw new Error(error.message);
  revalidatePath('/admin/requests');
}
