import Link from 'next/link';
import type { Asset } from '@/lib/catalogue';
import { requireAdmin } from '@/lib/supabase/server';
import { refreshFromSketchfab } from './actions';
import { AdminNav } from './nav';

export default async function AdminHome({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const db = await requireAdmin();
  const { done, checked, of } = await searchParams;
  const { data, error } = await db.from('assets').select('*').order('position').order('id');
  if (error) throw new Error(error.message);
  const assets = data as Asset[];
  const message =
    done === 'saved' ? 'Saved.' :
    done === 'deleted' ? 'Deleted.' :
    done === 'sketchfab' ? `Checked ${Number(checked)} of ${Number(of)} Sketchfab listings.` : '';

  return (
    <>
      <AdminNav />
      <h1>Assets ({assets.length})</h1>
      {message && <p role="status">{message}</p>}
      <form action={refreshFromSketchfab}>
        <button>Fill creator and licence from Sketchfab</button>
      </form>
      <div className="scroll">
        <table>
          <thead><tr><th>Title</th><th>Category</th><th>Creator</th><th>Status</th></tr></thead>
          <tbody>
            {assets.map((a) => (
              <tr key={a.id}>
                <td><Link href={`/admin/edit/${a.id}`}>{a.title}</Link></td>
                <td>{a.category}</td>
                <td>{a.creator || '—'}</td>
                <td>{a.published ? 'Live' : 'Hidden'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
