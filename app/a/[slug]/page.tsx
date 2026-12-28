import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { checkedLabel, colour, REUSE, sketchfabUid, yesNo } from '@/lib/catalogue';
import { getAssets, getPublicAssetFiles, getRelated, getSpin } from '@/lib/data';
import { Licence, Price } from '../../components/badges';
import { Card } from '../../components/card';
import { Gallery } from '../../components/gallery';
import { RequestSection } from '../../components/request-section';
import { SpinViewer } from '../../components/spin-viewer';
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
    openGraph: { title: asset.title, description, url: `/a/${asset.slug}`, images: [asset.images[0] ?? '/share.png'] },
  };
}

export default async function AssetPage({ params }: Props) {
  const { slug } = await params;
  const assets = await getAssets();
  const asset = assets.find((a) => a.slug === slug);
  if (!asset) notFound();

  const freeFiles = asset.is_free ? await getPublicAssetFiles(asset.id) : [];
  const spinUrl = await getSpin(asset.id);
  const related = await getRelated(asset);
  const details: [string, React.ReactNode][] = [
    ...(asset.creator ? [['Creator', asset.creator] as [string, React.ReactNode]] : []),
    ['Price', <Price key="price" asset={asset} />],
    ['Licence', <Licence key="licence" value={asset.licence} />],
    ['Reuse rights', REUSE[asset.reuse]],
    ['Licence link', asset.licence_url
      ? <a href={asset.licence_url} target="_blank" rel="noopener noreferrer">Read the licence</a>
      : 'Not provided'],
    ['Licence checked', checkedLabel(asset.licence_checked_on)],
    ['File formats', asset.formats === 'See source' ? 'Not listed' : asset.formats],
    ...(asset.file_size ? [['File size', asset.file_size] as [string, React.ReactNode]] : []),
    ...(asset.texture_res ? [['Texture resolution', asset.texture_res] as [string, React.ReactNode]] : []),
    ...(asset.units ? [['Units', asset.units] as [string, React.ReactNode]] : []),
    ['Rigged', yesNo(asset.rigged)],
    ['Animated', yesNo(asset.animated)],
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
    sameAs: asset.source_url || undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <SiteHeader />
      <main className="w">
        <p><Link href="/">Back to all assets</Link></p>
        <div className="view">
          <div>
            <Gallery
              key={asset.id}
              title={asset.title}
              images={asset.images}
              imageAlts={asset.image_alts}
              uid={sketchfabUid(asset.source_url)}
            />
            {spinUrl && <SpinViewer title={asset.title} url={spinUrl} />}
            <p>{asset.description}</p>
            {asset.note && <p className="sub">{asset.note}</p>}
          </div>
          <aside style={{ '--c': colour(asset.category) } as React.CSSProperties}>
            <h1>{asset.title}</h1>
            <dl>{details.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            {asset.attribution && <p className="fine"><strong>Credit and conditions:</strong> {asset.attribution}</p>}
            {asset.source_url && <a className="p" href={asset.source_url} target="_blank" rel="noopener noreferrer">View on {asset.source}</a>}
            <p className="report"><Link href={`/report?asset=${asset.slug}`} prefetch={false}>Report or request removal</Link></p>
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
