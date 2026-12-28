import type { Metadata } from 'next';
import Script from 'next/script';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/baloo-2';
import { siteUrl } from '@/lib/catalogue';
import { getSettings } from '@/lib/data';
import { SiteFooter } from './components/site-footer';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'Indic3D: Indian assets for VFX and 3D', template: '%s | Indic3D' },
  description: 'Find Indian 3D models, scans and VFX reference for live-action and game production.',
  openGraph: { siteName: 'Indic3D', images: ['/share.png'] },
  twitter: { card: 'summary_large_image' },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { analytics_token } = await getSettings();
  return (
    <html lang="en">
      <body>
        {children}
        <SiteFooter />
        {analytics_token && (
          <Script src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: analytics_token })} />
        )}
      </body>
    </html>
  );
}
