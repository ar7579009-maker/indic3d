import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { serverClient } from '@/lib/supabase/server';
import { SiteHeader } from '../../components/site-header';
import { UploadForm } from '../forms';

export const metadata: Metadata = { title: 'New upload', robots: { index: false } };

export default async function NewUpload() {
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect('/account');
  return (
    <>
      <SiteHeader />
      <main className="w prose">
        <p><Link href="/account">Back to my uploads</Link></p>
        <h1>New upload</h1>
        <UploadForm />
      </main>
    </>
  );
}
