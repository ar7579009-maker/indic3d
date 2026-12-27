'use client';
import Link from 'next/link';
import { useState } from 'react';
import { colour, type Asset } from '@/lib/catalogue';

function Thumb({ asset }: { asset: Asset }) {
  const [broken, setBroken] = useState(false);
  const src = asset.images[0];
  return (
    <div className="th" style={{ '--c': colour(asset.category) } as React.CSSProperties}>
      <span>Preview pending</span>
      {src && !broken && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src} alt="" loading="lazy" onError={() => setBroken(true)}
          // An image that failed before the page became interactive never fires onError.
          ref={(img) => { if (img?.complete && img.naturalWidth === 0) setBroken(true); }}
        />
      )}
    </div>
  );
}

export function Card({ asset }: { asset: Asset }) {
  return (
    <Link className="card" href={`/a/${asset.slug}`}>
      <Thumb asset={asset} />
      <h3>{asset.title}</h3>
      <div className="meta">
        <span>{asset.type}, {asset.source}</span>
        <span>{asset.is_free ? 'Free' : 'Price at source'}</span>
      </div>
    </Link>
  );
}
