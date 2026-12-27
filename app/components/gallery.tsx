'use client';
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';

export function Gallery({ title, images, uid }: { title: string; images: string[]; uid?: string }) {
  const [shown, setShown] = useState(0);
  const views: { label: string; big: React.ReactNode; small: React.ReactNode }[] = [];
  if (uid) {
    views.push({
      label: '3D view',
      big: <iframe title="3D preview" src={`https://sketchfab.com/models/${uid}/embed`} allow="autoplay; fullscreen" allowFullScreen />,
      small: '3D view',
    });
  }
  for (let i = 0; i < Math.max(4, images.length); i++) {
    const label = `Image ${i + 1}`;
    const picture = images[i] ? <img src={images[i]} alt={`${title}, image ${i + 1}`} /> : null;
    views.push({ label, big: picture ?? <span>{label} not added yet</span>, small: picture ?? label });
  }
  return (
    <>
      <div className="pre">{views[shown]?.big}</div>
      <div className="shots">
        {views.map((v, i) => (
          <button key={v.label} type="button" aria-pressed={i === shown} aria-label={v.label} onClick={() => setShown(i)}>{v.small}</button>
        ))}
      </div>
    </>
  );
}
