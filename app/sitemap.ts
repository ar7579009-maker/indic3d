import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/catalogue';
import { getAssets } from '@/lib/data';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  return [{ url: base }, { url: `${base}/privacy` }, { url: `${base}/terms` }, ...(await getAssets()).map((a) => ({ url: `${base}/a/${a.slug}` }))];
}
