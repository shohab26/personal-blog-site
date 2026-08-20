import type { Metadata } from 'next';

import { siteOrigin } from '@/lib/format';
import config from '@/site.config';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin(config) || 'http://localhost:3000'),
  title: { default: config.title, template: `%s · ${config.title}` },
  description: config.tagline,
  openGraph: { title: config.title, description: config.tagline, type: 'website' },
  twitter: { card: 'summary_large_image' },
  alternates: { types: { 'application/rss+xml': '/feed.xml' } },
  icons: {
    icon: `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#F2A93C"/><text x="16" y="22" font-family="monospace" font-size="17" font-weight="600" text-anchor="middle" fill="#0A0F16">${config.title[0] ?? 'S'}</text></svg>`
    )}`,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={config.lang}>
      <body>{children}</body>
    </html>
  );
}
