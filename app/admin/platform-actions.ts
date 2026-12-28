'use server';
import { randomUUID } from 'node:crypto';
import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { removeStored, storedSize } from '@/lib/files';
import { PREVIEW_BUCKET, PRIVATE_FILES_BUCKET } from '@/lib/private-files';
import { r2Delete, r2OldKeys } from '@/lib/r2';
import { requireOwner } from '@/lib/supabase/server';
import { imageKind } from '@/lib/uploads';

const back = (page: string, key: 'done' | 'error', text: string) => redirect(`/admin/${page}?${key}=${encodeURIComponent(text)}`);

function refreshSite() {
  updateTag('assets');
  revalidatePath('/', 'layout');
}

export async function updateReport(form: FormData) {
  const db = await requireOwner();
  const id = Number(form.get('id'));
  const step = String(form.get('step'));
  const now = new Date().toISOString();
  const { data: report } = await db.from('reports').select('asset_id,acknowledged_at').eq('id', id).maybeSingle();
  if (!report) back('reports', 'error', 'Report not found.');

  if (step === 'draft' && report!.asset_id) {
    const { error } = await db.from('assets').update({ published: false }).eq('id', report!.asset_id);
    if (error) back('reports', 'error', error.message);
    refreshSite();
  }
  const patch = step === 'resolve'
    ? { resolved_at: now, acknowledged_at: report!.acknowledged_at ?? now }
    : { acknowledged_at: report!.acknowledged_at ?? now };
  const { error } = await db.from('reports').update(patch).eq('id', id);
  if (error) back('reports', 'error', error.message);
  back('reports', 'done', step === 'draft' ? 'Listing moved to draft. Reply to the reporter.' : 'Report updated.');
}

export async function reviewUpload(form: FormData) {
  const db = await requireOwner();
  const id = Number(form.get('id'));
  const approve = form.get('decision') === 'approve';
  const reason = String(form.get('reason') ?? '').trim();
  const added: string[] = [];
  const urls: string[] = [];
  let problem = '';

  if (approve) {
    const { data: files, error } = await db.from('submission_files').select('*').eq('submission_id', id).eq('confirmed', true).order('id');
    if (error) back('uploads', 'error', error.message);
    for (const file of files!) {
      if (file.kind === 'model') {
        if (await storedSize(db, file.object_key, file.storage) !== Number(file.size_bytes)) problem = `${file.file_name} is missing or has changed.`;
        continue;
      }
      // Copy each preview to the public bucket, only if it really is an image.
      const { data: blob } = await db.storage.from(PRIVATE_FILES_BUCKET).download(file.object_key);
      const bytes = blob ? new Uint8Array(await blob.arrayBuffer()) : null;
      const kind = bytes && imageKind(bytes);
      if (!kind) { problem = `${file.file_name} is not a JPG, PNG or WebP image.`; continue; }
      const key = `community/${id}/${randomUUID()}.${kind.ext}`;
      const { error: failed } = await db.storage.from(PREVIEW_BUCKET).upload(key, bytes!, { contentType: kind.mime });
      if (failed) { problem = failed.message; continue; }
      added.push(key);
      urls.push(db.storage.from(PREVIEW_BUCKET).getPublicUrl(key).data.publicUrl);
    }
  }

  if (!problem) {
    const { error } = await db.rpc('review_submission', { sub: id, approve, reason, image_urls: urls });
    problem = error?.message ?? '';
  }
  if (problem) {
    if (added.length) await db.storage.from(PREVIEW_BUCKET).remove(added);
    back('uploads', 'error', problem);
  }
  refreshSite();
  back('uploads', 'done', approve ? 'Approved. It is live.' : 'Sent back to the contributor.');
}

export async function blockContributor(form: FormData) {
  const db = await requireOwner();
  const { error } = await db.rpc('set_contributor_blocked', { target: String(form.get('user')), value: form.get('value') === 'true' });
  back('uploads', error ? 'error' : 'done', error?.message ?? 'Contributor updated.');
}

/** Delete stored files that no upload or asset refers to (left by abandoned uploads). */
export async function removeLeftovers() {
  const db = await requireOwner();
  const { data, error } = await db.rpc('leftover_uploads');
  if (error) back('uploads', 'error', error.message);
  const local = (data as { name: string }[]).map((r) => r.name);
  let count = local.length;
  if (local.length) await removeStored(db, local.map((object_key) => ({ object_key })));

  const remote = await r2OldKeys('submissions/');
  if (remote.length) {
    const [a, b] = await Promise.all([
      db.from('submission_files').select('object_key').in('object_key', remote),
      db.from('asset_files').select('object_key').in('object_key', remote),
    ]);
    // Never delete on a partial answer.
    if (a.error || b.error) back('uploads', 'error', 'Could not check which files are in use.');
    const used = new Set([...a.data!, ...b.data!].map((r) => r.object_key));
    for (const key of remote) if (!used.has(key)) { await r2Delete(key); count++; }
  }
  back('uploads', 'done', `${count} leftover ${count === 1 ? 'file' : 'files'} removed.`);
}

export type SettingsState = { message: string; ok?: boolean; n: number };

export async function saveSettings(prev: SettingsState, form: FormData): Promise<SettingsState> {
  const db = await requireOwner();
  const text = (k: string) => String(form.get(k) ?? '').trim();
  const row = {
    contact_name: text('contact_name'), contact_email: text('contact_email'),
    analytics_token: text('analytics_token'), uploads_open: form.get('uploads_open') === 'on',
  };
  const fail = (message: string) => ({ message, n: prev.n + 1 });
  if (row.uploads_open && !(row.contact_name && row.contact_email)) return fail('Add a grievance contact name and email before opening uploads.');
  if (!/^[A-Za-z0-9]{0,64}$/.test(row.analytics_token)) return fail('Paste only the token: letters and numbers, not the whole script.');
  const { data, error } = await db.from('site_settings').update(row).eq('id', true).select('id');
  if (error || !data?.length) return fail(`Not saved: ${error?.message ?? 'run supabase/platform.sql first.'}`);
  updateTag('settings');
  revalidatePath('/', 'layout');
  return { message: 'Saved.', ok: true, n: prev.n + 1 };
}

export async function saveAlerts(prev: SettingsState, form: FormData): Promise<SettingsState> {
  const db = await requireOwner();
  const intent = String(form.get('intent'));
  const n = prev.n + 1;
  if (intent === 'test') {
    const { error } = await db.rpc('send_test_alert');
    return { message: error?.message ?? 'Test sent. Check Telegram in a few seconds.', ok: !error, n };
  }
  const new_token = intent === 'remove' ? '' : String(form.get('token') ?? '').trim();
  const new_chat = intent === 'remove' ? '' : String(form.get('chat') ?? '').trim();
  if (intent === 'save' && !(new_token && new_chat)) return { message: 'Enter both the bot token and the chat ID.', n };
  const { error } = await db.rpc('set_alert_config', { new_token, new_chat });
  revalidatePath('/admin/settings');
  return { message: error?.message ?? (intent === 'remove' ? 'Alerts turned off.' : 'Saved. Send a test.'), ok: !error, n };
}
