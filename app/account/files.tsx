'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PRIVATE_FILES_BUCKET } from '@/lib/private-files';
import { browserClient } from '@/lib/supabase/client';
import { MODEL_ACCEPT, PREVIEW_ACCEPT } from '@/lib/uploads';
import { finishUpload, removeUpload, startUpload } from './actions';

export type UploadedFile = { id: number; kind: string; file_name: string; size_bytes: number; confirmed: boolean };

const megabytes = (n: number) => `${(n / 1048576).toFixed(n < 1048576 ? 2 : 1)} MB`;

export function Files({ submissionId, files }: { submissionId: number; files: UploadedFile[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function send(kind: 'model' | 'preview', list: FileList) {
    const problems: string[] = [];
    setError('');
    for (const file of Array.from(list)) {
      setBusy(`Uploading ${file.name}…`);
      try {
        const start = await startUpload(submissionId, kind, file.name, file.size);
        if ('error' in start) throw new Error(start.error);
        let sent = '';
        if (start.put) {
          const res = await fetch(start.put.url, { method: 'PUT', headers: start.put.headers, body: file });
          if (!res.ok) sent = `upload failed (${res.status}).`;
        } else if (start.signed) {
          const { error: failed } = await browserClient().storage.from(PRIVATE_FILES_BUCKET)
            .uploadToSignedUrl(start.signed.path, start.signed.token, file);
          if (failed) sent = failed.message;
        }
        // Always finish: it removes the placeholder if nothing arrived.
        const { error: failed } = await finishUpload(start.fileId);
        if (sent || failed) throw new Error(sent || failed);
      } catch (e) {
        problems.push(`${file.name}: ${e instanceof Error ? e.message : 'upload failed.'}`);
      }
    }
    setBusy('');
    setError(problems.join(' '));
    router.refresh();
  }

  async function remove(id: number) {
    setBusy('Removing…');
    const result = await removeUpload(id);
    setError(result.error);
    setBusy('');
    router.refresh();
  }

  const picker = (kind: 'model' | 'preview', label: string, accept: string) => (
    <label>{label}
      <input type="file" multiple accept={accept} disabled={Boolean(busy)}
        onChange={(e) => { const input = e.currentTarget; if (input.files) void send(kind, input.files).then(() => { input.value = ''; }); }} />
    </label>
  );

  return (
    <section className="stack">
      <h2>Files</h2>
      {picker('preview', 'Preview images (JPG, PNG or WebP, up to 4, 5 MB each)', PREVIEW_ACCEPT)}
      {picker('model', 'Asset files (up to 5, 50 MB each)', MODEL_ACCEPT)}
      {busy && <p role="status">{busy}</p>}
      {error && <p role="alert">{error}</p>}
      {files.length ? (
        <ul className="files">
          {files.map((f) => (
            <li key={f.id}>
              <span>{f.kind === 'preview' ? 'Image' : 'File'}: {f.file_name} ({megabytes(f.size_bytes)}){f.confirmed ? '' : ', not finished'}</span>
              <button type="button" disabled={Boolean(busy)} onClick={() => void remove(f.id)}>Remove</button>
            </li>
          ))}
        </ul>
      ) : <p>No files yet.</p>}
    </section>
  );
}
