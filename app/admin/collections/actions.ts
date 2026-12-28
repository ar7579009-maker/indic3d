'use server';
import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { slugify } from '@/lib/catalogue';
import { isOwner, requireAdmin, requireOwner } from '@/lib/supabase/server';

function refreshSite() {
  updateTag('assets');
  revalidatePath('/', 'layout');
}

const fail = (path: string, message: string): never => redirect(`${path}?error=${encodeURIComponent(message)}`);

export async function createCollection(form: FormData) {
  const db = await requireAdmin();
  const title = String(form.get('title') ?? '').trim();
  if (!title || title.length > 200) fail('/admin/collections', 'Add a title of up to 200 characters.');
  const base = slugify(title);
  for (let i = 1; ; i++) {
    const { data, error } = await db.from('collections')
      .insert({ title, slug: i === 1 ? base : `${base}-${i}`, position: 1000 }).select('id').single();
    if (!error) redirect(`/admin/collections/${data.id}`);
    if (error.code !== '23505' || i >= 20) fail('/admin/collections', `Not created: ${error.message}`);
  }
}

export async function saveCollection(form: FormData) {
  const db = await requireAdmin();
  const owner = await isOwner(db);
  const id = Number(form.get('id'));
  const path = `/admin/collections/${id}`;
  const title = String(form.get('title') ?? '').trim();
  if (!title || title.length > 200) fail(path, 'Add a title of up to 200 characters.');
  const { data, error } = await db.from('collections').update({
    title,
    description: String(form.get('description') ?? '').trim().slice(0, 1000),
    position: Math.trunc(Number(form.get('position'))) || 0,
    ...(owner ? { published: form.get('published') === 'on' } : {}),
  }).eq('id', id).select('id');
  if (error || !data?.length) fail(path, `Not saved: ${error?.message ?? 'only an owner can change a live collection'}`);
  const { error: items } = await db.rpc('set_collection_items', { cid: id, asset_ids: form.getAll('asset').map(Number) });
  if (items) fail(path, `The details were saved, but not the list of assets: ${items.message}`);
  refreshSite();
  redirect(`${path}?done=1`);
}

export async function deleteCollection(form: FormData) {
  const db = await requireOwner();
  const { error } = await db.from('collections').delete().eq('id', Number(form.get('id')));
  if (error) fail('/admin/collections', error.message);
  refreshSite();
  redirect('/admin/collections?done=deleted');
}
