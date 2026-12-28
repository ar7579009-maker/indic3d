import Link from 'next/link';
import type { Asset } from '@/lib/catalogue';
import { isOwner, requireAdmin } from '@/lib/supabase/server';
import { refreshFromSketchfab } from './actions';
import { AdminNav } from './nav';

export default async function AdminHome({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const db = await requireAdmin();
  const owner = await isOwner(db);
  const { done, checked, of, q = '', drafts, p } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  let query = db.from('assets').select('*', { count: 'exact' });
  if (q) query = query.ilike('title', `%${q.replace(/[\\%_]/g, '\\$&')}%`);
  if (drafts) query = query.eq('published', false);
  const { data, error, count } = await query.order('position').order('id').range((page - 1) * 100, page * 100 - 1);
  if (error) throw new Error(error.message);
  const assets = data as Asset[];
  const total = count ?? assets.length;
  const link = (n: number) => `/admin?${new URLSearchParams({ q, drafts: drafts ?? '', p: String(n) })}`;
  const message =
    done === 'saved' ? 'Saved.' :
    done === 'denied' ? 'That needs owner access.' :
    done === 'deleted' ? 'Deleted.' :
    done === 'sketchfab' ? `Checked ${Number(checked)} of ${Number(of)} Sketchfab listings.` : '';

  return (
    <>
      <AdminNav />
      <h1>Assets ({total})</h1>
      {message && <p role="status">{message}</p>}
      {owner && (
        <form action={refreshFromSketchfab}>
          <button>Fill creator, licence and preview from Sketchfab</button>
        </form>
      )}
      <form action="/admin" role="search">
        <input name="q" type="search" defaultValue={q} placeholder="Search titles" aria-label="Search titles" />
        <label><input type="checkbox" name="drafts" value="1" defaultChecked={Boolean(drafts)} /> Drafts only</label>
        <button>Search</button>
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
                <td>{a.published ? 'Live' : 'Draft'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        {page > 1 && <><Link href={link(page - 1)}>Previous</Link> </>}
        Page {page} of {Math.max(1, Math.ceil(total / 100))}
        {page * 100 < total && <> <Link href={link(page + 1)}>Next</Link></>}
      </p>
    </>
  );
}
