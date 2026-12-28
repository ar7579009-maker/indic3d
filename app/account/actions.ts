'use server';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { CATEGORIES } from '@/lib/catalogue';
import { blankStored, storedSize } from '@/lib/files';
import { PRIVATE_FILES_BUCKET } from '@/lib/private-files';
import { r2PutUrl, r2Ready } from '@/lib/r2';
import { serverClient } from '@/lib/supabase/server';
import { serviceClient, serviceReady } from '@/lib/supabase/service';
import { COMMUNITY_TYPES, LICENCES, TERMS_VERSION } from '@/lib/uploads';

// Every export here is a public endpoint: each one must start by checking who is asking.
export type ActionState = { error: string; ok?: boolean; values?: Record<string, string>; n: number };

async function signedIn() {
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect('/account');
  return { db, user };
}

const read = (form: FormData) =>
  Object.fromEntries([...form.entries()].filter(([k]) => !k.startsWith('$')).map(([k, v]) => [k, String(v).trim()]));

export async function signInWithGoogle() {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  const proto = h.get('x-forwarded-proto')?.split(',')[0] ?? 'https';
  const db = await serverClient();
  const { data, error } = await db.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${proto}://${host}/auth/callback` },
  });
  redirect(error || !data.url ? '/account?error=signin' : data.url);
}

export async function signOutUser() {
  const db = await serverClient();
  await db.auth.signOut();
  redirect('/account');
}

export async function acceptTerms(prev: ActionState, form: FormData): Promise<ActionState> {
  const { db } = await signedIn();
  const values = read(form);
  const fail = (error: string) => ({ error, values, n: prev.n + 1 });
  if (values.adult !== 'on') return fail('Confirm that you are 18 or older.');
  if (values.agree !== 'on') return fail('Agree to the terms and privacy notice to continue.');
  const { error } = await db.rpc('accept_terms', { new_name: values.name, is_adult: true, version: TERMS_VERSION });
  if (error) return fail(error.message);
  redirect('/account');
}

export async function saveUpload(prev: ActionState, form: FormData): Promise<ActionState> {
  const { db } = await signedIn();
  const values = read(form);
  const fail = (error: string) => ({ error, values, n: prev.n + 1 });
  if (!values.title || values.title.length > 200) return fail('Add a title of up to 200 characters.');
  if (!CATEGORIES.some(([c]) => c === values.category)) return fail('Choose a category.');
  if (!(COMMUNITY_TYPES as readonly string[]).includes(values.type)) return fail('Choose a type.');
  if (!(LICENCES as readonly string[]).includes(values.licence)) return fail('Choose a licence.');
  if ((values.description ?? '').length > 4000 || (values.keywords ?? '').length > 300) return fail('The description or keywords are too long.');

  const id = Number(values.id) || null;
  const { data, error } = await db.rpc('save_submission', {
    sub: id, new_title: values.title, new_description: values.description, new_category: values.category,
    new_type: values.type, new_keywords: values.keywords, new_licence: values.licence,
  });
  if (error) return fail(error.message);
  if (!id) redirect(`/account/${data}`);
  revalidatePath(`/account/${id}`);
  return { error: '', ok: true, values, n: prev.n + 1 };
}

export async function submitUpload(prev: ActionState, form: FormData): Promise<ActionState> {
  const { db } = await signedIn();
  const { error } = await db.rpc('submit_submission', { sub: Number(form.get('id')), rights: form.get('rights') === 'on' });
  if (error) return { error: error.message, n: prev.n + 1 };
  redirect('/account?done=submitted');
}

type Start =
  | { error: string }
  | { fileId: number; put?: { url: string; headers: Record<string, string> }; signed?: { path: string; token: string } };

export async function startUpload(submissionId: number, kind: string, name: string, size: number): Promise<Start> {
  const { user } = await signedIn();
  if (!serviceReady()) return { error: 'Uploads aren’t set up yet.' };
  if (!Number.isSafeInteger(submissionId) || !Number.isSafeInteger(size) || typeof name !== 'string' || !name) {
    return { error: 'Choose a file.' };
  }
  const service = serviceClient();
  const storage = kind === 'model' && r2Ready() ? 'r2' : 'supabase';
  const { data, error } = await service.rpc('reserve_upload', {
    uid: user.id, sub: submissionId, file_kind: kind, name, size, store: storage,
  }).single();
  if (error) return { error: error.message };
  const { file_id: fileId, key } = data as { file_id: number; key: string };
  if (storage === 'r2') return { fileId, put: await r2PutUrl(key, size) };

  const { data: signed, error: signError } = await service.storage.from(PRIVATE_FILES_BUCKET).createSignedUploadUrl(key);
  if (signError) {
    await service.rpc('remove_upload', { uid: user.id, file: fileId });
    return { error: signError.message };
  }
  return { fileId, signed: { path: key, token: signed.token } };
}

/** Removes a file the signed-in person owns, if their upload is still editable. */
async function dropFile(userId: string, fileId: number) {
  const service = serviceClient();
  const { data, error } = await service.rpc('remove_upload', { uid: userId, file: fileId });
  if (error) return error.message;
  // If storage fails here, the object is unreferenced and the owner's clean-up removes it.
  await blankStored(service, data).catch((e) => console.error('Object not removed:', e.message));
  return '';
}

export async function finishUpload(fileId: number): Promise<{ error: string }> {
  const { user } = await signedIn();
  if (!serviceReady() || !Number.isSafeInteger(fileId)) return { error: 'File not found.' };
  const service = serviceClient();
  const { data: file } = await service.from('submission_files')
    .select('object_key,storage,confirmed,submission_id,submissions!inner(user_id)').eq('id', fileId).maybeSingle();
  if (!file || (file.submissions as unknown as { user_id: string }).user_id !== user.id) return { error: 'File not found.' };
  if (file.confirmed) return { error: '' };

  const size = await storedSize(service, file.object_key, file.storage);
  const problem = !size ? 'The upload didn’t arrive.'
    : (await service.rpc('confirm_upload', { uid: user.id, file: fileId, actual: size })).error?.message ?? '';
  if (problem) await dropFile(user.id, fileId);
  revalidatePath(`/account/${file.submission_id}`);
  return { error: problem };
}

export async function removeUpload(fileId: number): Promise<{ error: string }> {
  const { user } = await signedIn();
  if (!serviceReady() || !Number.isSafeInteger(fileId)) return { error: 'File not found.' };
  const error = await dropFile(user.id, fileId);
  revalidatePath('/account', 'layout');
  return { error };
}

export async function discardUpload(form: FormData) {
  const { user } = await signedIn();
  if (serviceReady()) {
    const service = serviceClient();
    const { data, error } = await service.rpc('discard_submission', { uid: user.id, sub: Number(form.get('id')) });
    if (!error) await blankStored(service, data).catch((e) => console.error('Objects not removed:', e.message));
  }
  redirect('/account');
}

export async function askDeletion() {
  const { db, user } = await signedIn();
  const { error } = await db.from('reports').insert({
    reason: 'privacy', details: 'Please delete my account and uploads.', email: user.email,
  });
  redirect(error ? '/account?error=delete' : '/account?done=asked');
}
