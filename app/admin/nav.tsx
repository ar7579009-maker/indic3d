import Link from 'next/link';
import { signOut } from './actions';

export function AdminNav() {
  return (
    <nav>
      <Link href="/admin">Assets</Link>
      <Link href="/admin/new">Add asset</Link>
      <Link href="/admin/requests">Requests</Link>
      <Link href="/">View site</Link>
      <form action={signOut}><button>Sign out</button></form>
    </nav>
  );
}
