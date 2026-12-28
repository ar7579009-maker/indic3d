import type { Asset } from '@/lib/catalogue';

export function Price({ asset }: { asset: Pick<Asset, 'is_free' | 'source_url' | 'source'> }) {
  if (asset.is_free) return <span className="badge free">Free</span>;
  if (asset.source_url) return <span className="badge ext" title={`Check availability and price at ${asset.source}.`}>Check source price</span>;
  return <span className="badge ask">On request</span>;
}

export function Licence({ value }: { value: string }) {
  return ['', 'See source', 'Not set yet'].includes(value.trim())
    ? <span className="badge warn">Licence not checked</span>
    : <span className="badge free">{value}</span>;
}
