import { notFound } from 'next/navigation';
import { isLicensed, type Asset } from '@/lib/catalogue';
import { isOwner, requireAdmin } from '@/lib/supabase/server';
import { AdminNav } from '../../nav';
import { deleteCollection, saveCollection } from '../actions';
import { ConfirmDelete } from './confirm-delete';

type Row = Pick<Asset, 'id' | 'title' | 'published' | 'reuse' | 'licence' | 'licence_checked_on'>;

const status = (a: Row) =>
  !a.published ? 'hidden: draft'
    : !isLicensed(a) ? 'hidden: no checked reuse licence'
      : a.reuse === 'noncommercial' ? `${a.licence}, non-commercial` : a.licence;

export default async function EditCollection({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ done?: string; error?: string }>;
}) {
  const db = await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const { data: set } = await db.from('collections').select('*,collection_items(asset_id,position)').eq('id', id).maybeSingle();
  if (!set) notFound();
  const { data, error } = await db.from('assets').select('id,title,published,reuse,licence,licence_checked_on').order('title');
  if (error) throw new Error(error.message);
  const owner = await isOwner(db);
  const locked = !owner && set.published;
  const { done, error: problem } = await searchParams;
  // Chosen assets first, in their saved order, so saving keeps that order.
  const order = new Map<number, number>(set.collection_items.map((i: { asset_id: number; position: number }) => [i.asset_id, i.position]));
  const assets = (data as Row[]).sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9));
  return (
    <>
      <AdminNav />
      <h1>Edit collection</h1>
      {done && <p role="status">Saved.</p>}
      {problem && <p role="alert">{problem}</p>}
      <form action={saveCollection} className="stack">
        <input type="hidden" name="id" value={id} />
        <label>Title<input name="title" required maxLength={200} defaultValue={set.title} /></label>
        <label>Description<textarea name="description" rows={3} maxLength={1000} defaultValue={set.description} /></label>
        <label>Order (lower comes first)<input name="position" type="number" defaultValue={set.position} /></label>
        {owner && <label className="check"><input type="checkbox" name="published" defaultChecked={set.published} /> Live on the site</label>}
        <fieldset>
          <legend>Assets</legend>
          {assets.map((a) => (
            <label key={a.id} className="check">
              <input type="checkbox" name="asset" value={a.id} defaultChecked={order.has(a.id)} />
              <span>{a.title} <span className="fine">({status(a)})</span></span>
            </label>
          ))}
        </fieldset>
        <p className="fine">{locked ? 'This collection is live. Only an owner can change it.' : 'Visitors see only assets that are live and have a checked reuse licence.'}</p>
        <button className="p" disabled={locked}>Save collection</button>
      </form>
      {owner && <ConfirmDelete id={id} action={deleteCollection} />}
    </>
  );
}
