import { requireAdmin } from '@/lib/supabase/server';
import { AdminNav } from '../nav';
import { SetupNeeded } from '../setup-needed';

export default async function Searches() {
  const db = await requireAdmin();
  const { data, error } = await db.rpc('search_miss_summary');
  if (error) return <SetupNeeded title="Searches that found nothing" detail={error.message} />;
  const rows = data as { query: string; times: number; last_seen: string }[];
  return (
    <>
      <AdminNav />
      <h1>Searches that found nothing</h1>
      <p>What people looked for and you don’t list yet.</p>
      {!rows.length ? <p>None recorded yet.</p> : (
        <table>
          <thead><tr><th>Search</th><th>Times</th><th>Last</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.query}><td>{r.query}</td><td>{r.times}</td><td>{new Date(r.last_seen).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
