import type { Metadata } from 'next';
import { siteUrl } from '@/lib/catalogue';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'Indic3D: Indian assets for VFX and 3D', template: '%s | Indic3D' },
  description: 'Find Indian 3D models, scans and VFX reference for live-action and game production.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..700&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
