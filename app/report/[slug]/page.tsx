import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAsset } from '@/lib/data';
import { ReportForm } from '../../components/report-form';
import { SiteHeader } from '../../components/site-header';

export const metadata = { title: 'Report a listing', robots: { index: false } };

export default async function Report({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const asset = await getAsset(slug);
  if (!asset) notFound();
  return (
    <>
      <SiteHeader />
      <main className="w prose">
        <p><Link href={`/a/${asset.slug}`}>Back to the listing</Link></p>
        <h1>Report “{asset.title}”</h1>
        <ReportForm assetId={asset.id} />
      </main>
    </>
  );
}
