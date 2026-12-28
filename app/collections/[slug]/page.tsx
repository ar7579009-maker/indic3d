import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCollections } from '@/lib/data';
import { Card } from '../../components/card';
import { RequestSection } from '../../components/request-section';
import { SiteHeader } from '../../components/site-header';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

const find = async (params: Props['params']) => {
  const { slug } = await params;
  return (await getCollections()).find((c) => c.slug === slug);
};

export async function generateStaticParams() {
  return (await getCollections()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const set = await find(params);
  if (!set) return { title: 'Collection not found' };
  return { title: set.title, description: set.description, alternates: { canonical: `/collections/${set.slug}` } };
}

export default async function CollectionPage({ params }: Props) {
  const set = await find(params);
  if (!set) notFound();
  return (
    <>
      <SiteHeader />
      <main className="w" id="main">
        <p><Link href="/collections">All collections</Link></p>
        <h1>{set.title}</h1>
        <p className="sub">{set.description}</p>
        <h2 className="sr">Assets in this collection</h2>
        <div className="grid">{set.assets.map((a) => <Card key={a.id} asset={a} />)}</div>
        <RequestSection />
      </main>
    </>
  );
}
