'use client';

import { useState } from 'react';
import { MAX_SPIN_BYTES, SPIN_BUCKET, SPIN_FILE } from '@/lib/private-files';
import { browserClient } from '@/lib/supabase/client';
import { refreshSpin } from './files-actions';

export function SpinUpload({ assetId, locked }: { assetId: number; locked: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const path = `${assetId}/${SPIN_FILE}`;

  async function legacyKeys() {
    const bucket = browserClient().storage.from(SPIN_BUCKET);
    const { data, error } = await bucket.list(String(assetId), { limit: 100 });
    if (error) throw new Error(`Could not check old 360° files: ${error.message}`);
    return (data ?? [])
      .filter(({ name }) => name === 'meta.json' || /^r[0-8]\.json$/.test(name))
      .map(({ name }) => `${assetId}/${name}`);
  }

  async function upload(file?: File) {
    if (!file) return;
    if (!/\.spin$/i.test(file.name) || file.size < 1 || file.size > MAX_SPIN_BYTES) {
      setMessage('Choose a non-empty .spin file no larger than 50 MB.');
      return;
    }
    const bucket = browserClient().storage.from(SPIN_BUCKET);
    setBusy(true);
    setMessage('Uploading…');
    try {
      const { error } = await bucket.upload(path, file, {
        contentType: 'application/octet-stream',
        cacheControl: '31536000',
        upsert: true,
      });
      if (error) throw new Error(error.message);
      const oldFiles = await legacyKeys();
      if (oldFiles.length) {
        const { error: removeError } = await bucket.remove(oldFiles);
        if (removeError) {
          await refreshSpin();
          throw new Error(`The new view uploaded, but old tiles could not be removed: ${removeError.message}`);
        }
      }
      await refreshSpin();
      setMessage('360° view saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const bucket = browserClient().storage.from(SPIN_BUCKET);
    setBusy(true);
    setMessage('Removing…');
    try {
      const oldFiles = await legacyKeys();
      const { error } = await bucket.remove([path, ...oldFiles]);
      if (error) throw new Error(error.message);
      await refreshSpin();
      setMessage('360° view removed.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not remove the 360° view.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="stack">
      <h2>360° view</h2>
      <label>
        Upload the .spin file made with tools/make_spin.py
        <input type="file" accept=".spin" disabled={busy || locked} onChange={(e) => { void upload(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} />
      </label>
      <button type="button" disabled={busy || locked} onClick={() => void remove()}>Remove 360° view</button>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
