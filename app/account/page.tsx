import type { Metadata } from 'next';
import Link from 'next/link';
import { getSettings } from '@/lib/data';
import { serverClient } from '@/lib/supabase/server';
import { serviceReady } from '@/lib/supabase/service';
import { TERMS_VERSION } from '@/lib/uploads';
import { SiteHeader } from '../components/site-header';
import { askDeletion, signInWithGoogle, signOutUser } from './actions';
import { ConsentForm } from './forms';

export const metadata: Metadata = { title: 'Share your work', robots: { index: false } };

const STATUS: Record<string, string> = { draft: 'Draft', submitted: 'Waiting for review', live: 'Live', rejected: 'Not accepted' };

export default async function Account({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  const { done, error } = await searchParams;
  const settings = await getSettings();
  const open = settings.uploads_open && serviceReady();
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();

  const { data: profile } = user
    ? await db.from('profiles').select('*').eq('user_id', user.id).maybeSingle()
    : { data: null };
  const agreed = profile?.terms_version === TERMS_VERSION;
  const { data: uploads } = profile
    ? await db.from('submissions').select('id,title,status,reject_reason,asset_id').eq('user_id', user!.id).order('updated_at', { ascending: false })
    : { data: null };
  const { data: files } = uploads?.length
    ? await db.from('submission_files').select('size_bytes').in('submission_id', uploads.map((u) => u.id))
    : { data: null };
  const used = (files ?? []).reduce((total, f) => total + f.size_bytes, 0);

  return (
    <>
      <SiteHeader />
      <main className="w prose">
        <h1>Share your work</h1>
        {error && <p role="alert">{error === 'signin' ? 'Sign-in didn’t finish. Try again.' : 'That didn’t go through. Try again.'}</p>}
        {done === 'submitted' && <p role="status">Sent for review.</p>}
        {done === 'asked' && <p role="status">We’ve got your deletion request and will reply by email.</p>}

        {!user && (open ? (
          <>
            <p>Upload your own 3D models, scans and materials of India. Each one is checked before it goes live, and is a free download under the licence you pick.</p>
            <p className="fine">Signing in shares your name, email and picture link from Google with us. See the <Link href="/privacy">privacy notice</Link>. Accounts are for people aged 18 or over.</p>
            <form action={signInWithGoogle}><button className="p">Continue with Google</button></form>
          </>
        ) : <p>Uploads aren’t open yet. Want something made? <Link href="/#request">Request an asset</Link>.</p>)}

        {user && !agreed && (open ? (
          <>
            <p>Signed in as {user.email}. Before your first upload:</p>
            <ConsentForm name={profile?.display_name ?? user.user_metadata?.full_name ?? ''} />
          </>
        ) : <p>Uploads aren’t open yet.</p>)}

        {profile && uploads && (
          <>
            {!open && <p>New uploads are closed right now.</p>}
            {profile.blocked && <p role="alert">This account can’t upload. Contact us if you think this is a mistake.</p>}
            {open && agreed && !profile.blocked && <p><Link className="p" href="/account/new">New upload</Link></p>}
            <p className="fine">{(used / 1048576).toFixed(1)} MB of {Math.round(profile.quota_bytes / 1048576)} MB used</p>
            {uploads.length ? (
              <ul className="files">
                {uploads.map((u) => (
                  <li key={u.id}>
                    <span>
                      <Link href={`/account/${u.id}`}>{u.title}</Link> <span className={`badge ${u.status === 'live' ? 'free' : u.status === 'rejected' ? 'warn' : 'ask'}`}>{STATUS[u.status]}</span>
                      {u.status === 'rejected' && <span className="reason">{u.reject_reason}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p>Nothing uploaded yet.</p>}
          </>
        )}

        {user && (
          <div className="row">
            {profile && <form action={askDeletion}><button>Ask us to delete my account</button></form>}
            <form action={signOutUser}><button>Sign out</button></form>
          </div>
        )}
      </main>
    </>
  );
}
