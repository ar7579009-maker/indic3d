'use client';
import { useActionState } from 'react';
import { signIn } from '../actions';

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, { error: '', n: 0 });
  return (
    <form action={action} key={state.n} className="stack">
      <label>Email<input name="email" type="email" required autoComplete="username" defaultValue={state.values?.email} /></label>
      <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
      {state.error && <p role="alert">{state.error}</p>}
      <button className="p" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}
