import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/catalogue';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/account'] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
