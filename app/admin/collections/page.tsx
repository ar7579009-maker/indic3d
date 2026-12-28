import Link from 'next/link';
import { requireAdmin } from '@/lib/supabase/server';
import { AdminNav } from '../nav';
import { createCollection } from './actions';

export default async function AdminCollections({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  const db = await requireAdmin();
  const { done, error: problem } = await searchParams;
  const { data, error } = await db.from('collections')
    .select('id,title,published,collection_items(asset_id)').order('position').order('id');
  const tableMissing = error?.code === 'PGRST205' || error?.code === '42P01';
  if (error && !tableMissing) throw new Error(error.message);
  return (
    <>
      <AdminNav />
      <h1>Collections</h1>
      {done === 'deleted' && <p role="status">Deleted.</p>}
      {problem && <p role="alert">{problem}</p>}
      {tableMissing && <p role="alert">Run supabase/details-and-collections.sql in the Supabase SQL Editor first.</p>}
      <div className="scroll">
        <table>
          <thead><tr><th>Title</th><th>Assets ticked</th><th>Status</th></tr></thead>
          <tbody>
            {(data ?? []).map((c) => (
              <tr key={c.id}>
                <td><Link href={`/admin/collections/${c.id}`}>{c.title}</Link></td>
                <td>{c.collection_items.length}</td>
                <td>{c.published ? 'Live' : 'Draft'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>New collection</h2>
      <form action={createCollection} className="stack">
        <label>Title<input name="title" required maxLength={200} /></label>
        <button className="p">Create draft</button>
      </form>
    </>
  );
}
