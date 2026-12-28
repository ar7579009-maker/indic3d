'use client';
import './globals.css';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="w prose">
          <h1>Something went wrong</h1>
          <p><button className="p" onClick={reset}>Try again</button></p>
        </main>
      </body>
    </html>
  );
}
