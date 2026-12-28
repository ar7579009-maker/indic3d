'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { CATEGORIES } from '@/lib/catalogue';
import { COMMUNITY_TYPES, LICENCES } from '@/lib/uploads';
import { acceptTerms, discardUpload, saveUpload, submitUpload } from './actions';

export function ConsentForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(acceptTerms, { error: '', n: 0 });
  return (
    <form action={action} key={state.n} className="stack">
      <label>Display name, shown on your uploads
        <input name="name" required minLength={2} maxLength={60} defaultValue={state.values?.name ?? name} />
      </label>
      <label className="check"><input type="checkbox" name="adult" required defaultChecked={state.values?.adult === 'on'} /> I am 18 or older.</label>
      <label className="check">
        <input type="checkbox" name="agree" required defaultChecked={state.values?.agree === 'on'} />
        <span>I agree to the <Link href="/terms" target="_blank">terms</Link> and to my data being used as the <Link href="/privacy" target="_blank">privacy notice</Link> describes.</span>
      </label>
      {state.error && <p role="alert">{state.error}</p>}
      <button className="p" disabled={pending}>Continue</button>
    </form>
  );
}

export function UploadForm({ values }: { values?: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveUpload, { error: '', n: 0 });
  const v = state.values ?? values ?? { category: CATEGORIES[0][0], type: COMMUNITY_TYPES[0], licence: LICENCES[0] };
  return (
    <form action={action} key={state.n} className="stack">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <label>Title<input name="title" required maxLength={200} defaultValue={v.title} /></label>
      <label>Category<select name="category" defaultValue={v.category}>{CATEGORIES.map(([c]) => <option key={c}>{c}</option>)}</select></label>
      <label>Type<select name="type" defaultValue={v.type}>{COMMUNITY_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label>Licence for people who download it<select name="licence" defaultValue={v.licence}>{LICENCES.map((l) => <option key={l}>{l}</option>)}</select></label>
      <p className="fine">CC BY: free to use with credit. CC BY-NC: with credit, not for commercial work. CC0: no conditions.</p>
      <label>Description<textarea name="description" rows={4} maxLength={4000} defaultValue={v.description} /></label>
      <label>Search keywords<input name="keywords" maxLength={300} defaultValue={v.keywords} /></label>
      {state.error && <p role="alert">{state.error}</p>}
      {state.ok && <p role="status">Saved.</p>}
      <button className="p" disabled={pending}>{pending ? 'Saving…' : v.id ? 'Save details' : 'Save and add files'}</button>
    </form>
  );
}

export function SubmitForm({ id }: { id: number }) {
  const [state, action, pending] = useActionState(submitUpload, { error: '', n: 0 });
  return (
    <>
      <form action={action} className="stack">
        <h2>Send for review</h2>
        <input type="hidden" name="id" value={id} />
        <label className="check"><input type="checkbox" name="rights" required /> I made this, or have the right to share it under this licence.</label>
        <p className="fine">Save any changes to the details first. You can’t edit while it is being reviewed.</p>
        {state.error && <p role="alert">{state.error}</p>}
        <button className="p" disabled={pending}>{pending ? 'Sending…' : 'Send for review'}</button>
      </form>
      <form action={discardUpload} className="danger" onSubmit={(e) => { if (!confirm('Delete this upload and its files?')) e.preventDefault(); }}>
        <input type="hidden" name="id" value={id} />
        <button>Delete upload</button>
      </form>
    </>
  );
}
