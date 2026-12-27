import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { colour, sketchfabUid } from '@/lib/catalogue';
import { getAssets, getPublicAssetFiles } from '@/lib/data';
import { Card } from '../../components/card';
import { Gallery } from '../../components/gallery';
import { RequestSection } from '../../components/request-section';
import { SiteHeader } from '../../components/site-header';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getAssets()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const asset = (await getAssets()).find((a) => a.slug === slug);
  if (!asset) return { title: 'Asset not found' };
  const description = asset.description || `${asset.title}: ${asset.type} listed on ${asset.source}.`;
  return {
    title: asset.title,
    description,
    alternates: { canonical: `/a/${asset.slug}` },
    openGraph: { title: asset.title, description, url: `/a/${asset.slug}`, images: asset.images.slice(0, 1) },
  };
}

export default async function AssetPage({ params }: Props) {
  const { slug } = await params;
  const assets = await getAssets();
  const asset = assets.find((a) => a.slug === slug);
  if (!asset) notFound();

  const freeFiles = asset.is_free ? await getPublicAssetFiles(asset.id) : [];
  const related = assets.filter((a) => a.category === asset.category && a.id !== asset.id).slice(0, 4);
  const details = [
    ...(asset.creator ? [['Creator', asset.creator]] : []),
    ['Price', asset.is_free ? 'Free' : 'See source'],
    ['Licence', asset.licence],
    ['File formats', asset.formats],
    ['Type', asset.type],
    ['Category', asset.category],
    ['Source', asset.source],
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: asset.title,
    description: asset.description,
    image: asset.images[0],
    isAccessibleForFree: asset.is_free,
    creator: asset.creator ? { '@type': 'Person', name: asset.creator } : undefined,
    sameAs: asset.source_url,
  };

  return (
    <>
      <style>{`body{--bg:${colour(asset.category)}}`}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <SiteHeader />
      <main className="w">
        <p><Link href="/">Back to all assets</Link></p>
        <div className="view">
          <div>
            <Gallery key={asset.id} title={asset.title} images={asset.images} uid={sketchfabUid(asset.source_url)} />
            <p>{asset.description}</p>
            {asset.note && <p className="sub">{asset.note}</p>}
          </div>
          <aside>
            <h1>{asset.title}</h1>
            <dl>{details.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <a className="p" href={asset.source_url} target="_blank" rel="noopener noreferrer">View on {asset.source}</a>
          </aside>
        </div>
        {freeFiles.length > 0 && (
          <section>
            <h2>Free downloads</h2>
            <ul>
              {freeFiles.map((file) => (
                <li key={file.id}>
                  <a className="p" href={`/a/${asset.slug}/files/${file.id}/download`}>Download {file.file_name}</a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {related.length > 0 && (
          <>
            <h2>More in {asset.category}</h2>
            <div className="grid">{related.map((a) => <Card key={a.id} asset={a} />)}</div>
          </>
        )}
        <RequestSection />
      </main>
    </>
  );
}
