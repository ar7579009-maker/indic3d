import Link from 'next/link';
import { signOut } from '../actions';
import { LoginForm } from './form';

export default async function Login({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams;
  return (
    <>
      <p><Link href="/">Back to the site</Link></p>
      <h1>Admin sign in</h1>
      {denied && (
        <form action={signOut}>
          <p role="alert">That account isn’t an admin.</p>
          <button>Sign out</button>
        </form>
      )}
      <LoginForm />
    </>
  );
}
