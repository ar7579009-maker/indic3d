import { isOwner, requireAdmin } from '@/lib/supabase/server';
import { deleteRequest } from '../actions';
import { AdminNav } from '../nav';

export default async function Requests() {
  const db = await requireAdmin();
  const owner = await isOwner(db);
  const { data, error } = await db.from('asset_requests').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return (
    <>
      <AdminNav />
      <h1>Requests</h1>
      {!data.length ? <p>No requests yet.</p> : (
        <div className="scroll">
          <table>
            <thead><tr><th>Date</th><th>Wanted</th><th>Email</th><th /></tr></thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.created_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
                  <td>{r.asset}</td>
                  <td><a href={`mailto:${encodeURIComponent(r.email).replace('%40', '@')}`}>{r.email}</a></td>
                  <td>
                    {owner && <form action={deleteRequest}>
                      <input type="hidden" name="id" value={r.id} />
                      <button>Delete</button>
                    </form>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
