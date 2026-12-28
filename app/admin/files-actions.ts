'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath, updateTag } from 'next/cache';
import { downloadUrl, removeStored, storedSize } from '@/lib/files';
import { MAX_PRIVATE_FILE_BYTES } from '@/lib/private-files';
import { r2PutUrl, r2Ready } from '@/lib/r2';
import { isOwner, requireAdmin, requireOwner } from '@/lib/supabase/server';

export type AssetFile = {
  id: number;
  asset_id: number;
  object_key: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
  is_public: boolean;
  storage?: string;
};

type Result<T> = { ok: true; value: T } | { ok: false; error: string };
const failed = <T>(error: string): Result<T> => ({ ok: false, error });

function refreshPublicFiles() {
  updateTag('assets');
  revalidatePath('/', 'layout');
}

export async function refreshSpin() {
  refreshPublicFiles();
}

function cleanFileName(value: string) {
  const name = value.replace(/\\/g, '/').split('/').pop()?.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return name && name !== '.' && name !== '..' ? name.slice(0, 200) : '';
}

/** R2 has no database rules of its own, so check here who may change this asset's files. */
async function editableAsset(db: Awaited<ReturnType<typeof requireAdmin>>, assetId: number) {
  const { data, error } = await db.from('assets').select('published').eq('id', assetId).maybeSingle();
  if (error) return `Could not verify the asset: ${error.message}`;
  if (!data) return 'Asset not found.';
  if (data.published && !(await isOwner(db))) return 'Only an owner can change files on a live asset.';
  return '';
}

export async function createAssetFilePath(
  assetId: number,
  fileName: string,
  size: number,
): Promise<Result<{ objectKey: string; put?: { url: string; headers: Record<string, string> } }>> {
  const db = await requireAdmin();
  const safeName = cleanFileName(fileName);
  if (!Number.isInteger(assetId) || assetId < 1 || !safeName) return failed('Choose a valid asset and filename.');
  if (!Number.isSafeInteger(size) || size < 1 || size > MAX_PRIVATE_FILE_BYTES) return failed('Files must be non-empty and no larger than 50 MB.');
  const problem = await editableAsset(db, assetId);
  if (problem) return failed(problem);

  const objectKey = `asset-files/${assetId}/${randomUUID()}-${safeName.normalize('NFKD').replace(/[^A-Za-z0-9._-]+/g, '-').slice(-100)}`;
  return { ok: true, value: { objectKey, put: r2Ready() ? await r2PutUrl(objectKey, size) : undefined } };
}

export async function completeAssetFileUpload(
  assetId: number,
  objectKey: string,
  fileName: string,
): Promise<Result<AssetFile>> {
  const db = await requireAdmin();
  const safeName = cleanFileName(fileName);
  if (!Number.isInteger(assetId) || assetId < 1 || !safeName
      || !new RegExp(`^asset-files/${assetId}/[A-Za-z0-9._-]+$`).test(objectKey)) {
    return failed('The uploaded file details are invalid.');
  }
  const problem = await editableAsset(db, assetId);
  if (problem) return failed(problem);
  // Never clean up a key that already belongs to a saved file.
  const { data: taken } = await db.from('asset_files').select('id').eq('object_key', objectKey);
  if (taken?.length) return failed('That file is already saved.');

  const storage = r2Ready() ? 'r2' : 'supabase';
  const discard = () => removeStored(db, [{ object_key: objectKey, storage }]).catch(() => {});
  const sizeBytes = await storedSize(db, objectKey, storage);
  if (!sizeBytes || sizeBytes > MAX_PRIVATE_FILE_BYTES) {
    await discard();
    return failed('The upload did not arrive, or is larger than 50 MB.');
  }

  const { data, error } = await db
    .from('asset_files')
    .insert({
      asset_id: assetId,
      object_key: objectKey,
      file_name: safeName,
      content_type: 'application/octet-stream',
      size_bytes: sizeBytes,
      ...(storage === 'r2' ? { storage } : {}),
    })
    .select('*')
    .single();
  if (error) {
    await discard();
    return failed(`Could not save file details: ${error.message}`);
  }

  refreshPublicFiles();
  return { ok: true, value: data as AssetFile };
}

export async function createAssetFileDownloadUrl(fileId: number): Promise<Result<{ downloadUrl: string }>> {
  const db = await requireAdmin();
  if (!Number.isInteger(fileId) || fileId < 1) return failed('Invalid file.');
  const { data: file, error } = await db.from('asset_files').select('*').eq('id', fileId).maybeSingle();
  if (error) return failed(`Could not find the file: ${error.message}`);
  if (!file) return failed('File not found.');
  try {
    return { ok: true, value: { downloadUrl: await downloadUrl(db, file) } };
  } catch (e) {
    return failed(`Could not prepare the temporary download: ${(e as Error).message}`);
  }
}

export async function deleteAssetFile(fileId: number): Promise<Result<{ id: number }>> {
  const db = await requireAdmin();
  if (!Number.isInteger(fileId) || fileId < 1) return failed('Invalid file.');

  const { data: file, error: lookupError } = await db.from('asset_files').select('*').eq('id', fileId).maybeSingle();
  if (lookupError) return failed(`Could not find the file: ${lookupError.message}`);
  if (!file) return failed('File not found.');
  const problem = await editableAsset(db, file.asset_id);
  if (problem) return failed(problem);

  try {
    await removeStored(db, [file]);
  } catch (e) {
    return failed(`Could not delete the stored file: ${(e as Error).message}`);
  }
  const { error: deleteError } = await db.from('asset_files').delete().eq('id', fileId);
  if (deleteError) return failed(`Stored file deleted, but its database record was not: ${deleteError.message}`);
  refreshPublicFiles();
  return { ok: true, value: { id: fileId } };
}

export async function setFileVisibility(fileId: number, isPublic: boolean): Promise<Result<null>> {
  const db = await requireOwner();
  const { data, error } = await db.from('asset_files').update({ is_public: isPublic }).eq('id', fileId).select('id');
  if (error || !data?.length) return failed(`Could not change visibility: ${error?.message ?? 'file not found'}`);
  refreshPublicFiles();
  return { ok: true, value: null };
}
