import { requireOwner } from '@/lib/supabase/server';
import { setTeamMember } from '../actions';
import { AdminNav } from '../nav';

export default async function Team({ searchParams }: { searchParams: Promise<{ error?: string; done?: string }> }) {
  const db = await requireOwner();
  const { error, done } = await searchParams;
  const { data, error: failed } = await db.rpc('list_team');
  if (failed) throw new Error(failed.message);
  const team = data as { user_id: string; email: string; role: string }[];
  return (
    <>
      <AdminNav />
      <h1>Team</h1>
      <p>Owners publish, delete, change file visibility and manage the team. Editors create and edit drafts.</p>
      {error && <p role="alert">{error}</p>}
      {done && <p role="status">Access updated.</p>}
      <table>
        <thead><tr><th>Email</th><th>Role</th></tr></thead>
        <tbody>{team.map((m) => <tr key={m.user_id}><td>{m.email}</td><td>{m.role}</td></tr>)}</tbody>
      </table>
      <h2>Add or change access</h2>
      <form action={setTeamMember} className="stack">
        <label>Email of an existing Supabase user<input name="email" type="email" required /></label>
        <label>Access
          <select name="role"><option value="editor">Editor</option><option value="owner">Owner</option><option value="none">Remove access</option></select>
        </label>
        <button className="p">Save access</button>
      </form>
    </>
  );
}
