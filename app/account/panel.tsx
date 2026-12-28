'use client';

import type { User } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { CATEGORIES, TYPES } from '@/lib/catalogue';
import { MAX_PREVIEW_BYTES, MAX_PRIVATE_FILE_BYTES, PREVIEW_BUCKET, PRIVATE_FILES_BUCKET } from '@/lib/private-files';
import { browserClient } from '@/lib/supabase/client';

type Upload = { id: number; title: string; published: boolean; review_status: string; review_note: string };
const ALLOWED = /\.(glb|fbx|obj|blend|zip|exr|hdr|mp4|png|jpe?g)$/i;
const LABEL: Record<string, string> = { draft: 'Not sent', submitted: 'In review', rejected: 'Rejected', approved: 'Not live' };

export function Panel() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [list, setList] = useState<Upload[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const { data } = browserClient().auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const load = useCallback(async (uid: string) => {
    const { data, error } = await browserClient().from('assets')
      .select('id,title,published,review_status,review_note').eq('submitted_by', uid).order('id', { ascending: false });
    if (error) setMessage(error.message);
    else setList(data);
  }, []);
  useEffect(() => { if (user) void load(user.id); }, [user, load]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const element = event.currentTarget;
    const form = new FormData(element);
    const pick = (name: string) => (form.getAll(name) as File[]).filter((f) => f.size > 0);
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const files = pick('files');
    const images = pick('images');
    if (!files.length || files.length > 3 || files.some((f) => !ALLOWED.test(f.name) || f.size > MAX_PRIVATE_FILE_BYTES))
      return setMessage('Add 1 to 3 files of an allowed type, 50 MB each at most.');
    if (images.length > 4 || images.some((f) => f.size > MAX_PREVIEW_BYTES))
      return setMessage('Add up to 4 images, 5 MB each at most.');

    const db = browserClient();
    const keys: string[] = [];
    let id = 0;
    setBusy(true);
    try {
      const links: string[] = [];
      for (const image of images) {
        setMessage(`Uploading ${image.name}…`);
        const key = `${user.id}/${crypto.randomUUID()}.${image.type.split('/')[1]}`;
        const { error } = await db.storage.from(PREVIEW_BUCKET).upload(key, image, { contentType: image.type });
        if (error) throw error;
        links.push(db.storage.from(PREVIEW_BUCKET).getPublicUrl(key).data.publicUrl);
      }
      const base = text('title').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'asset';
      const created = await db.from('assets').insert({
        slug: `${base}-${crypto.randomUUID().slice(0, 6)}`,
        title: text('title'), type: text('type'), category: text('category'), description: text('description'),
        creator: text('creator'), licence: text('licence'), source: 'Indic3D', source_url: '',
        formats: [...new Set(files.map((f) => f.name.split('.').pop()!.toUpperCase()))].join(', '),
        images: links, is_free: true, published: false, submitted_by: user.id, confirmed_at: new Date().toISOString(),
      }).select('id').single();
      if (created.error) throw created.error;
      id = created.data.id;
      for (const file of files) {
        setMessage(`Uploading ${file.name}…`);
        const safe = file.name.normalize('NFKD').replace(/[^A-Za-z0-9._-]+/g, '-').slice(-100);
        const key = `asset-files/${id}/${crypto.randomUUID()}-${safe}`;
        const type = file.type || 'application/octet-stream';
        const stored = await db.storage.from(PRIVATE_FILES_BUCKET).upload(key, file, { contentType: type });
        if (stored.error) throw stored.error;
        keys.push(key);
        const row = await db.from('asset_files').insert({ asset_id: id, object_key: key, file_name: file.name, content_type: type, size_bytes: file.size });
        if (row.error) throw row.error;
      }
      const sent = await db.from('assets').update({ review_status: 'submitted' }).eq('id', id);
      if (sent.error) throw sent.error;
      element.reset();
      setMessage('Sent for review.');
    } catch (error) {
      if (keys.length) await db.storage.from(PRIVATE_FILES_BUCKET).remove(keys);
      if (id) await db.from('assets').delete().eq('id', id);
      setMessage(`Upload failed: ${(error as Error).message}`);
    }
    await load(user.id);
    setBusy(false);
  }

  async function remove(id: number) {
    const db = browserClient();
    setBusy(true);
    const { data } = await db.from('asset_files').select('object_key').eq('asset_id', id);
    if (data?.length) await db.storage.from(PRIVATE_FILES_BUCKET).remove(data.map((f) => f.object_key));
    const { error } = await db.from('assets').delete().eq('id', id);
    if (error) setMessage(error.message);
    if (user) await load(user.id);
    setBusy(false);
  }

  if (user === undefined) return <p>Loading…</p>;
  if (!user) return (
    <>
      <p>Sign in to share your own work. We review every upload before it appears.</p>
      <button type="button" className="p" onClick={() => void browserClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/account` } })}>Sign in with Google</button>
      <p><small>You must be 18 or older. See the <a href="/terms">terms</a> and <a href="/privacy">privacy notice</a>.</small></p>
    </>
  );
  return (
    <>
      <p>{user.email} <button type="button" onClick={() => void browserClient().auth.signOut()}>Sign out</button></p>
      <h2>My uploads</h2>
      {!list.length && <p>Nothing yet.</p>}
      <ul>
        {list.map((a) => (
          <li key={a.id}>
            {a.title}: <strong>{a.published ? 'Live' : LABEL[a.review_status]}</strong>
            {a.review_status === 'rejected' && ` (${a.review_note})`}{' '}
            {!a.published && (a.review_status === 'draft' || a.review_status === 'rejected') && <button type="button" disabled={busy} onClick={() => void remove(a.id)}>Delete</button>}
          </li>
        ))}
      </ul>
      <h2>New upload</h2>
      <form className="report" onSubmit={submit}>
        <label>Title<input name="title" required maxLength={200} /></label>
        <label>Type<select name="type">{TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>Category<select name="category">{CATEGORIES.map(([name]) => <option key={name}>{name}</option>)}</select></label>
        <label>Description<textarea name="description" rows={3} maxLength={4000} /></label>
        <label>Creator name to credit<input name="creator" required maxLength={100} /></label>
        <label>Licence<select name="licence"><option>CC BY 4.0</option><option>CC0</option><option>CC BY-NC 4.0</option></select></label>
        <label>Files (up to 3, 50 MB each)<input name="files" type="file" multiple required accept=".glb,.fbx,.obj,.blend,.zip,.exr,.hdr,.mp4,.png,.jpg,.jpeg" /></label>
        <label>Preview images (up to 4, 5 MB each)<input name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" /></label>
        <label className="freeonly"><input type="checkbox" required /> I’m 18 or older, I have the right to share this, and I accept the terms.</label>
        <button className="p" disabled={busy}>Send for review</button>
      </form>
      {message && <p role="status">{message}</p>}
    </>
  );
}
