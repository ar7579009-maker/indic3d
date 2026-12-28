import type { Metadata } from 'next';
import Link from 'next/link';
import { getAssets, getSettings } from '@/lib/data';
import { Contact } from '../components/contact';
import { ReportForm } from '../components/report-form';
import { SiteHeader } from '../components/site-header';

export const metadata: Metadata = { title: 'Report or request removal', robots: { index: false } };

export default async function Report({ searchParams }: { searchParams: Promise<{ asset?: string }> }) {
  const { asset: slug } = await searchParams;
  const [assets, settings] = await Promise.all([getAssets(), getSettings()]);
  const asset = assets.find((a) => a.slug === slug);
  return (
    <>
      <SiteHeader />
      <main className="w prose">
        <h1>Report or request removal</h1>
        {asset
          ? <p>About: <Link href={`/a/${asset.slug}`}>{asset.title}</Link></p>
          : <p>Tell us which page or account this is about.</p>}
        <ReportForm assetId={asset?.id} />
        <p>Grievance contact: <Contact settings={settings} />.</p>
      </main>
    </>
  );
}
