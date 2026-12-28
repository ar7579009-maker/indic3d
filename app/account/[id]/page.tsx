import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { serverClient } from '@/lib/supabase/server';
import { SiteHeader } from '../../components/site-header';
import { Files, type UploadedFile } from '../files';
import { SubmitForm, UploadForm } from '../forms';

export const metadata: Metadata = { title: 'My upload', robots: { index: false } };

export default async function MyUpload({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect('/account');
  if (!Number.isSafeInteger(id)) notFound();
  const { data: sub } = await db.from('submissions').select('*').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!sub) notFound();
  const { data: files } = await db.from('submission_files')
    .select('id,kind,file_name,size_bytes,confirmed').eq('submission_id', id).order('id');
  const { data: asset } = sub.asset_id
    ? await db.from('assets').select('slug').eq('id', sub.asset_id).eq('published', true).maybeSingle()
    : { data: null };
  const editable = sub.status === 'draft' || sub.status === 'rejected';

  return (
    <>
      <SiteHeader />
      <main className="w prose">
        <p><Link href="/account">Back to my uploads</Link></p>
        <h1>{sub.title}</h1>
        {sub.status === 'rejected' && <p role="alert">Not accepted: {sub.reject_reason}</p>}
        {sub.status === 'submitted' && <p role="status">Waiting for review.</p>}
        {sub.status === 'live' && (asset
          ? <p role="status">Live. <Link href={`/a/${asset.slug}`}>See the page</Link>. To take it down, <Link href={`/report?asset=${asset.slug}`}>request removal</Link>.</p>
          : <p role="status">Approved, but hidden from the site at the moment.</p>)}
        {editable ? (
          <>
            <UploadForm values={{
              id: String(sub.id), title: sub.title, category: sub.category, type: sub.type,
              licence: sub.licence, description: sub.description, keywords: sub.keywords,
            }} />
            <Files submissionId={sub.id} files={(files ?? []) as UploadedFile[]} />
            <SubmitForm id={sub.id} />
          </>
        ) : (
          <ul>{(files ?? []).map((f) => <li key={f.id}>{f.file_name}</li>)}</ul>
        )}
      </main>
    </>
  );
}
