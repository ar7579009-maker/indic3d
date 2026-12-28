'use client';
import { useState } from 'react';

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [note, setNote] = useState('');
  return (
    <>
      <button type="button" onClick={() => navigator.clipboard.writeText(text).then(
        () => setNote('Copied.'),
        () => setNote('Could not copy. Select the text instead.'),
      )}>{label}</button>
      <span role="status" className="fine">{note}</span>
    </>
  );
}
