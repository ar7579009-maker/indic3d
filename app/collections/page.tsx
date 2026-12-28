import type { Metadata } from 'next';
import Link from 'next/link';
import { getCollections } from '@/lib/data';
import { RequestSection } from '../components/request-section';
import { SiteHeader } from '../components/site-header';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Collections',
  description: 'Indian assets grouped by theme, each with a checked reuse licence.',
  alternates: { canonical: '/collections' },
};

export default async function Collections() {
  const collections = await getCollections();
  return (
    <>
      <SiteHeader />
      <main className="w" id="main">
        <h1>Collections</h1>
        <p className="sub">Grouped by theme. Every asset here has a reuse licence that was checked at its source.</p>
        <ul className="sets">
          {collections.map((c) => (
            <li key={c.id}>
              <Link className="card" href={`/collections/${c.slug}`}>
                <h2>{c.title}</h2>
                <p>{c.description}</p>
                <p className="meta">{c.assets.length} {c.assets.length === 1 ? 'asset' : 'assets'}</p>
              </Link>
            </li>
          ))}
        </ul>
        {!collections.length && <p className="sub">No collections yet.</p>}
        <RequestSection />
      </main>
    </>
  );
}
