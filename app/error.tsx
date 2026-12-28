'use client';
import Link from 'next/link';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="w prose">
      <h1>Something went wrong</h1>
      <p>The page couldn’t load. It may work if you try again.</p>
      <p><button className="p" onClick={reset}>Try again</button></p>
      <p><Link href="/">Back to all assets</Link></p>
    </main>
  );
}
