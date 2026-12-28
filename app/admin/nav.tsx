import Link from 'next/link';
import { isOwner, serverClient } from '@/lib/supabase/server';
import { signOut } from './actions';

export async function AdminNav() {
  const db = await serverClient();
  const owner = await isOwner(db);
  const [reports, uploads] = await Promise.all([
    db.from('reports').select('id', { count: 'exact', head: true }).is('resolved_at', null),
    owner ? db.from('submissions').select('id', { count: 'exact', head: true }).eq('status', 'submitted') : null,
  ]);
  const badge = (n?: number | null) => (n ? ` (${n})` : '');
  return (
    <nav>
      <Link href="/admin">Assets</Link>
      <Link href="/admin/new">Add asset</Link>
      <Link href="/admin/requests">Requests</Link>
      <Link href="/admin/reports">Reports{badge(reports.count)}</Link>
      {owner && <Link href="/admin/uploads">Uploads{badge(uploads?.count)}</Link>}
      <Link href="/admin/searches">Searches</Link>
      {owner && <Link href="/admin/team">Team</Link>}
      {owner && <Link href="/admin/settings">Settings</Link>}
      <Link href="/">View site</Link>
      <form action={signOut}><button>Sign out</button></form>
    </nav>
  );
}
