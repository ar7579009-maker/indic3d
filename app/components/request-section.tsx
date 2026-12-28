'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { sendRequest } from '../actions';

export function RequestSection() {
  const [state, action, pending] = useActionState(sendRequest, { message: '', n: 0 });
  return (
    <section className="req" id="request">
      <h2>Can’t find an asset?</h2>
      <form id="rf" action={action} key={state.n}>
        <input name="asset" required maxLength={500} placeholder="What do you need?" aria-label="Asset you need" defaultValue={state.asset} />
        <input name="email" type="email" required placeholder="Your email" aria-label="Your email" defaultValue={state.email} />
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
        <button className="p" disabled={pending}>{pending ? 'Sending…' : 'Send request'}</button>
      </form>
      <p role="status">{state.message}</p>
      <p className="fine">We use your email only to reply about this request, and delete it after about 12 months. <Link href="/privacy">Privacy</Link></p>
    </section>
  );
}
