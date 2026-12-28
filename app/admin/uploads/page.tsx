/* eslint-disable @next/next/no-img-element */
import { PRIVATE_FILES_BUCKET } from '@/lib/private-files';
import { requireOwner } from '@/lib/supabase/server';
import { AdminNav } from '../nav';
import { blockContributor, removeLeftovers, reviewUpload } from '../platform-actions';
import { SetupNeeded } from '../setup-needed';

type Item = {
  id: number; title: string; description: string; category: string; type: string; keywords: string;
  licence: string; user_id: string; display_name: string; email: string; blocked: boolean;
};

export default async function Uploads({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  const db = await requireOwner();
  const { done, error: problem } = await searchParams;
  const { data, error } = await db.rpc('review_queue');
  if (error) return <SetupNeeded title="Uploads to review" detail={error.message} />;
  const items = data as Item[];
  const { data: files } = items.length
    ? await db.from('submission_files').select('*').in('submission_id', items.map((i) => i.id)).eq('confirmed', true).order('id')
    : { data: [] };
  const previews = (files ?? []).filter((f) => f.kind === 'preview');
  const { data: signed } = previews.length
    ? await db.storage.from(PRIVATE_FILES_BUCKET).createSignedUrls(previews.map((f) => f.object_key), 300)
    : { data: [] };
  const src = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  return (
    <>
      <AdminNav />
      <h1>Uploads to review</h1>
      {done && <p role="status">{done}</p>}
      {problem && <p role="alert">{problem}</p>}
      {!items.length && <p>Nothing is waiting.</p>}
      {items.map((i) => (
        <article key={i.id} className="item">
          <h2>{i.title}</h2>
          <p className="fine">{i.display_name} ({i.email}){i.blocked && ', blocked'} · {i.category} · {i.type} · {i.licence}</p>
          <p className="pre-line">{i.description}</p>
          {i.keywords && <p className="fine">Keywords: {i.keywords}</p>}
          <div className="thumbs">
            {previews.filter((f) => f.submission_id === i.id).map((f) => (
              <a key={f.id} href={src.get(f.object_key) ?? '#'} target="_blank" rel="noopener noreferrer">
                <img src={src.get(f.object_key) ?? ''} alt={f.file_name} />
              </a>
            ))}
          </div>
          <ul>
            {(files ?? []).filter((f) => f.submission_id === i.id && f.kind === 'model').map((f) => (
              <li key={f.id}><a href={`/admin/uploads/file/${f.id}`}>{f.file_name}</a> ({(f.size_bytes / 1048576).toFixed(1)} MB)</li>
            ))}
          </ul>
          <p className="fine">Scan downloaded files before opening them.</p>
          <form action={reviewUpload} className="stack">
            <input type="hidden" name="id" value={i.id} />
            <label>Reason, if not accepting<input name="reason" maxLength={500} /></label>
            <div className="row">
              <button className="p" name="decision" value="approve">Approve and publish</button>
              <button name="decision" value="reject">Don’t accept</button>
            </div>
          </form>
          <form action={blockContributor}>
            <input type="hidden" name="user" value={i.user_id} />
            <input type="hidden" name="value" value={String(!i.blocked)} />
            <button>{i.blocked ? 'Unblock contributor' : 'Block contributor'}</button>
          </form>
        </article>
      ))}
      <form action={removeLeftovers} className="danger"><button>Remove leftover files from abandoned uploads</button></form>
    </>
  );
}
