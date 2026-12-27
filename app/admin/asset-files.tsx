'use client';

import { useState } from 'react';
import { MAX_PRIVATE_FILE_BYTES, PRIVATE_FILES_BUCKET } from '@/lib/private-files';
import { browserClient } from '@/lib/supabase/client';
import {
  completeAssetFileUpload,
  createAssetFileDownloadUrl,
  createAssetFilePath,
  deleteAssetFile,
  type AssetFile,
} from './files-actions';

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }
  return `${size.toFixed(1)} ${units[unit]}`;
}

export function AssetFiles({
  assetId,
  files: initialFiles,
  setupError,
}: {
  assetId: number;
  files: AssetFile[];
  setupError?: string;
}) {
  const [files, setFiles] = useState(initialFiles);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function upload(selected: FileList | null) {
    if (!selected?.length) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      for (const file of Array.from(selected)) {
        if (!file.size || file.size > MAX_PRIVATE_FILE_BYTES) {
          throw new Error(`${file.name}: files must be non-empty and no larger than 50 MB.`);
        }

        const contentType = file.type || 'application/octet-stream';
        const prepared = await createAssetFilePath(assetId, file.name);
        if (!prepared.ok) throw new Error(prepared.error);

        const { error: uploadError } = await browserClient()
          .storage.from(PRIVATE_FILES_BUCKET)
          .upload(prepared.value.objectKey, file, { contentType, upsert: false });
        if (uploadError) throw new Error(`${file.name}: Supabase Storage upload failed: ${uploadError.message}`);

        const saved = await completeAssetFileUpload(assetId, prepared.value.objectKey, file.name);
        if (!saved.ok) throw new Error(saved.error);
        setFiles((current) => [...current, saved.value]);
      }
      setNotice('Upload complete.');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function download(fileId: number) {
    setError('');
    try {
      const result = await createAssetFileDownloadUrl(fileId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      window.location.assign(result.value.downloadUrl);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not create the temporary download.');
    }
  }

  async function remove(fileId: number) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await deleteAssetFile(fileId);
      if (result.ok) setFiles((current) => current.filter((file) => file.id !== fileId));
      else setError(result.error);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not delete the file.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="stack">
      <h2>Private files</h2>
      <p>Files stay in a private bucket. Visitors can download them only when the asset is marked Free and shown on the site; paid and hidden files remain admin-only.</p>
      {setupError ? (
        <p role="alert">{setupError}</p>
      ) : (
        <>
          <label>
            Upload model files or footage (up to 50 MB each on the Free plan)
            <input
              type="file"
              multiple
              disabled={busy}
              onChange={(event) => {
                void upload(event.currentTarget.files);
                event.currentTarget.value = '';
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          {notice && <p role="status">{notice}</p>}
          {files.length ? (
            <ul>
              {files.map((file) => (
                <li key={file.id}>
                  {file.file_name} ({formatBytes(file.size_bytes)}){' '}
                  <button type="button" disabled={busy} onClick={() => void download(file.id)}>Download (5-minute link)</button>{' '}
                  <button type="button" disabled={busy} onClick={() => void remove(file.id)}>Delete</button>
                </li>
              ))}
            </ul>
          ) : (
            <p>No private files uploaded.</p>
          )}
        </>
      )}
    </section>
  );
}
