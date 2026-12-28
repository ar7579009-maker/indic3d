import { AdminNav } from './nav';

/** Shown instead of a crash when platform.sql hasn't been run yet. */
export function SetupNeeded({ title, detail }: { title: string; detail?: string }) {
  return (
    <>
      <AdminNav />
      <h1>{title}</h1>
      <p role="alert">This page needs one setup step: run <code>supabase/platform.sql</code> in the Supabase SQL Editor, then reload.</p>
      {detail && <p>Database message: {detail}</p>}
    </>
  );
}
