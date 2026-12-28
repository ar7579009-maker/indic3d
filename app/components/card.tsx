'use client';
import Link from 'next/link';
import { useState } from 'react';
import { colour, isVideo, licenceLabel, priceLabel, type CardData } from '@/lib/catalogue';

function Thumb({ asset }: { asset: CardData }) {
  const [broken, setBroken] = useState(false);
  const src = asset.image;
  return (
    <div className="th" style={{ '--c': colour(asset.category) } as React.CSSProperties}>
      <span>Preview pending</span>
      {src && !broken && isVideo(src) && (
        <video
          src={`${src}#t=2`} muted loop playsInline preload="metadata" onError={() => setBroken(true)}
          onMouseEnter={(e) => { e.currentTarget.play().catch(() => {}); }} onMouseLeave={(e) => e.currentTarget.pause()}
        />
      )}
      {src && !broken && !isVideo(src) && (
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

export function Card({ asset }: { asset: CardData }) {
  return (
    <Link className="card" href={`/a/${asset.slug}`}>
      <Thumb asset={asset} />
      <h3>{asset.title}</h3>
      <div className="meta">
        <span>{asset.type}, {asset.source}</span>
        <span className="badges"><b className={asset.is_free ? 'free' : ''}>{priceLabel(asset)}</b><b>{licenceLabel(asset.licence)}</b></span>
      </div>
    </Link>
  );
}
