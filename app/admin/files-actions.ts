'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath, updateTag } from 'next/cache';
import {
  MAX_PRIVATE_FILE_BYTES,
  PRIVATE_FILES_BUCKET,
  PRIVATE_FILE_DOWNLOAD_TTL_SECONDS,
} from '@/lib/private-files';
import { requireAdmin } from '@/lib/supabase/server';

export type AssetFile = {
  id: number;
  asset_id: number;
  object_key: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
};

type Result<T> = { ok: true; value: T } | { ok: false; error: string };
const failed = <T>(error: string): Result<T> => ({ ok: false, error });

function refreshPublicFiles() {
  updateTag('assets');
  revalidatePath('/', 'layout');
}

function cleanFileName(value: string) {
  const name = value.replace(/\\/g, '/').split('/').pop()?.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return name && name !== '.' && name !== '..' ? name.slice(0, 200) : '';
}

export async function createAssetFilePath(
  assetId: number,
  fileName: string,
): Promise<Result<{ objectKey: string }>> {
  const db = await requireAdmin();
  const safeName = cleanFileName(fileName);
  if (!Number.isInteger(assetId) || assetId < 1 || !safeName) return failed('Choose a valid asset and filename.');

  const { data: asset, error } = await db.from('assets').select('id').eq('id', assetId).maybeSingle();
  if (error) return failed(`Could not verify the asset: ${error.message}`);
  if (!asset) return failed('Asset not found.');

  const objectKey = `asset-files/${assetId}/${randomUUID()}-${safeName}`;
  return { ok: true, value: { objectKey } };
}

export async function completeAssetFileUpload(
  assetId: number,
  objectKey: string,
  fileName: string,
): Promise<Result<AssetFile>> {
  const db = await requireAdmin();
  const safeName = cleanFileName(fileName);
  if (!Number.isInteger(assetId) || assetId < 1 || !safeName || !objectKey.startsWith(`asset-files/${assetId}/`)) {
    return failed('The uploaded file details are invalid.');
  }

  const { data: object, error: infoError } = await db.storage.from(PRIVATE_FILES_BUCKET).info(objectKey);
  if (infoError) {
    const { error: cleanupError } = await db.storage.from(PRIVATE_FILES_BUCKET).remove([objectKey]);
    if (cleanupError) {
      return failed(`Could not verify the uploaded file (${infoError.message}); cleanup also failed: ${cleanupError.message}`);
    }
    return failed(`Could not verify the uploaded file: ${infoError.message}`);
  }

  const sizeBytes = object.size;
  if (!Number.isSafeInteger(sizeBytes) || !sizeBytes || sizeBytes > MAX_PRIVATE_FILE_BYTES) {
    const { error: cleanupError } = await db.storage.from(PRIVATE_FILES_BUCKET).remove([objectKey]);
    if (cleanupError) return failed(`The file exceeds the 50 MB limit, and cleanup failed: ${cleanupError.message}`);
    return failed('Files must be non-empty and no larger than 50 MB.');
  }

  const { data, error } = await db
    .from('asset_files')
    .insert({
      asset_id: assetId,
      object_key: objectKey,
      file_name: safeName,
      content_type: object.contentType || 'application/octet-stream',
      size_bytes: sizeBytes,
    })
    .select('id,asset_id,object_key,file_name,content_type,size_bytes,created_at')
    .single();

  if (error) {
    const { error: cleanupError } = await db.storage.from(PRIVATE_FILES_BUCKET).remove([objectKey]);
    if (cleanupError) return failed(`Could not save file details (${error.message}); cleanup also failed: ${cleanupError.message}`);
    return failed(`Could not save file details: ${error.message}`);
  }

  refreshPublicFiles();
  return { ok: true, value: data as AssetFile };
}

export async function createAssetFileDownloadUrl(fileId: number): Promise<Result<{ downloadUrl: string }>> {
  const db = await requireAdmin();
  if (!Number.isInteger(fileId) || fileId < 1) return failed('Invalid file.');

  const { data: file, error } = await db
    .from('asset_files')
    .select('object_key,file_name')
    .eq('id', fileId)
    .maybeSingle();
  if (error) return failed(`Could not find the file: ${error.message}`);
  if (!file) return failed('File not found.');

  const { data: signed, error: signError } = await db.storage
    .from(PRIVATE_FILES_BUCKET)
    .createSignedUrl(file.object_key, PRIVATE_FILE_DOWNLOAD_TTL_SECONDS, { download: file.file_name });
  if (signError) return failed(`Could not prepare the temporary download: ${signError.message}`);
  return { ok: true, value: { downloadUrl: signed.signedUrl } };
}

export async function deleteAssetFile(fileId: number): Promise<Result<{ id: number }>> {
  const db = await requireAdmin();
  if (!Number.isInteger(fileId) || fileId < 1) return failed('Invalid file.');

  const { data: file, error: lookupError } = await db
    .from('asset_files')
    .select('id,object_key')
    .eq('id', fileId)
    .maybeSingle();
  if (lookupError) return failed(`Could not find the file: ${lookupError.message}`);
  if (!file) return failed('File not found.');

  const { error: storageError } = await db.storage.from(PRIVATE_FILES_BUCKET).remove([file.object_key]);
  if (storageError) return failed(`Could not delete the stored file: ${storageError.message}`);

  const { error: deleteError } = await db.from('asset_files').delete().eq('id', fileId);
  if (deleteError) return failed(`Stored file deleted, but its database record was not: ${deleteError.message}`);
  refreshPublicFiles();
  return { ok: true, value: { id: fileId } };
}
