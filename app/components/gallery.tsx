'use client';
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';

export function Gallery({ title, images, imageAlts = [], uid }: {
  title: string; images: string[]; imageAlts?: string[]; uid?: string;
}) {
  const [shown, setShown] = useState(0);
  const [broken, setBroken] = useState<string[]>([]);
  const drop = (src: string) => setBroken((old) => (old.includes(src) ? old : [...old, src]));

  const views: { key: string; label: string; big: React.ReactNode; small: React.ReactNode }[] = [];
  if (uid) {
    views.push({
      key: uid,
      label: '3D view',
      big: <iframe title="3D preview" src={`https://sketchfab.com/models/${uid}/embed`} allow="autoplay; fullscreen" allowFullScreen />,
      small: '3D view',
    });
  }
  images.forEach((src, i) => {
    if (broken.includes(src)) return;
    // An image that failed before the page became interactive never fires onError, so check the ref too.
    const check = (img: HTMLImageElement | null) => { if (img?.complete && img.naturalWidth === 0) drop(src); };
    const alt = imageAlts[i]?.trim() || `Preview ${i + 1} of ${title}`;
    views.push({
      key: src,
      label: `Image ${i + 1}`,
      big: <img key={src} src={src} alt={alt} onError={() => drop(src)} ref={check} />,
      small: <img src={src} alt="" onError={() => drop(src)} ref={check} />,
    });
  });
  const current = Math.min(shown, views.length - 1);

  return (
    <>
      <div className="pre">{views[current]?.big ?? <span>No preview yet</span>}</div>
      {views.length > 1 && (
        <div className="shots">
          {views.map((v, i) => (
            <button key={v.key} type="button" aria-pressed={i === current} aria-label={v.label} onClick={() => setShown(i)}>{v.small}</button>
          ))}
        </div>
      )}
    </>
  );
}
