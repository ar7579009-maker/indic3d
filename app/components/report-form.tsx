'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { REASONS } from '@/lib/reports';
import { sendReport } from '../actions';

export function ReportForm({ assetId }: { assetId?: number }) {
  const [state, action, pending] = useActionState(sendReport, { message: '', n: 0 });
  if (state.ok) return <p role="status">{state.message}</p>;
  return (
    <form action={action} key={state.n} className="stack">
      <input type="hidden" name="asset_id" value={assetId ?? ''} />
      <label>Reason
        <select name="reason" required defaultValue={state.values?.reason ?? ''}>
          <option value="" disabled>Choose one</option>
          {REASONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>What is wrong?
        <textarea name="details" rows={5} required minLength={5} maxLength={2000} defaultValue={state.values?.details} />
      </label>
      <label>Your email<input name="email" type="email" required maxLength={254} defaultValue={state.values?.email} /></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
      {state.message && <p role="alert">{state.message}</p>}
      <button className="p" disabled={pending}>{pending ? 'Sending…' : 'Send report'}</button>
      <p className="fine">We use your email only to deal with this report. See our <Link href="/privacy">privacy notice</Link>.</p>
    </form>
  );
}
