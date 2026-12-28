import Link from 'next/link';
import { REASONS } from '@/lib/reports';
import { isOwner, requireAdmin } from '@/lib/supabase/server';
import { AdminNav } from '../nav';
import { updateReport } from '../platform-actions';
import { SetupNeeded } from '../setup-needed';

const when = (t: number | string) => new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });

export default async function Reports({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  const db = await requireAdmin();
  const owner = await isOwner(db);
  const { done, error: problem } = await searchParams;
  // Open reports first, oldest first.
  const { data, error } = await db.from('reports').select('*')
    .order('resolved_at', { ascending: false, nullsFirst: true }).order('created_at').limit(200);
  if (error) return <SetupNeeded title="Reports and removal requests" detail={error.message} />;
  const now = Date.now();
  return (
    <>
      <AdminNav />
      <h1>Reports and removal requests</h1>
      {done && <p role="status">{done}</p>}
      {problem && <p role="alert">{problem}</p>}
      {!data.length && <p>No reports.</p>}
      {data.map((r) => {
        const [, label, hours] = REASONS.find(([v]) => v === r.reason) ?? REASONS[REASONS.length - 1];
        const made = Date.parse(r.created_at);
        const due = made + hours * 3600_000;
        const late = !r.resolved_at && (now > due || (!r.acknowledged_at && now > made + 24 * 3600_000));
        return (
          <article key={r.id} className="item">
            <h2>{label}</h2>
            <p>
              {r.asset_id
                ? <Link href={`/admin/edit/${r.asset_id}`}>{r.asset_title}</Link>
                : r.asset_title || 'No particular asset'}
              {' · '}<a href={`mailto:${encodeURIComponent(r.email).replace('%40', '@')}`}>{r.email}</a>
            </p>
            <p className="pre-line">{r.details}</p>
            <p className="fine">
              Received {when(made)}. {r.resolved_at ? `Resolved ${when(r.resolved_at)}.` : `Resolve by ${when(due)}.`}
              {!r.resolved_at && (r.acknowledged_at ? ' Acknowledged.' : ' Not acknowledged yet.')}
              {late && <strong className="badge warn"> Overdue</strong>}
            </p>
            {owner && !r.resolved_at && (
              <form action={updateReport} className="row">
                <input type="hidden" name="id" value={r.id} />
                {!r.acknowledged_at && <button name="step" value="ack">I’ve replied to them</button>}
                {r.asset_id && <button name="step" value="draft">Move listing to draft</button>}
                <button name="step" value="resolve">Mark resolved</button>
              </form>
            )}
          </article>
        );
      })}
      {data.length > 0 && <p className="fine">Draft hides a listing and its downloads. To remove its files and pictures as well, delete the asset.</p>}
    </>
  );
}
