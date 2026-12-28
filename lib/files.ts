import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { PRIVATE_FILES_BUCKET, PRIVATE_FILE_DOWNLOAD_TTL_SECONDS } from './private-files';
import { r2Delete, r2GetUrl, r2Size, r2Write } from './r2';

export type StoredFile = { object_key: string; file_name: string; storage?: string };

export async function downloadUrl(db: SupabaseClient, file: StoredFile) {
  if (file.storage === 'r2') return r2GetUrl(file.object_key, file.file_name, PRIVATE_FILE_DOWNLOAD_TTL_SECONDS);
  const { data, error } = await db.storage.from(PRIVATE_FILES_BUCKET)
    .createSignedUrl(file.object_key, PRIVATE_FILE_DOWNLOAD_TTL_SECONDS, { download: file.file_name });
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

/** Size of the stored object, or null if it isn't there. */
export async function storedSize(db: SupabaseClient, key: string, storage?: string) {
  if (storage === 'r2') return r2Size(key);
  const { data, error } = await db.storage.from(PRIVATE_FILES_BUCKET).info(key);
  return error ? null : (data.size ?? null);
}

export async function removeStored(db: SupabaseClient, files: { object_key: string; storage?: string }[]) {
  const local = files.filter((f) => f.storage !== 'r2').map((f) => f.object_key);
  if (local.length) {
    const { error } = await db.storage.from(PRIVATE_FILES_BUCKET).remove(local);
    if (error) throw new Error(error.message);
  }
  for (const f of files) if (f.storage === 'r2') await r2Delete(f.object_key);
}

/**
 * Removes a contributor's file by overwriting it with a tiny placeholder. An upload
 * link stays valid for a while, and it can't write over something that exists.
 * The owner's "remove leftovers" button deletes the placeholders later.
 */
export async function blankStored(db: SupabaseClient, files: { object_key: string; storage?: string }[]) {
  for (const f of files) {
    if (f.storage === 'r2') await r2Write(f.object_key, 'removed');
    else {
      const { error } = await db.storage.from(PRIVATE_FILES_BUCKET)
        .upload(f.object_key, new Blob(['removed']), { upsert: true });
      if (error) throw new Error(error.message);
    }
  }
}
