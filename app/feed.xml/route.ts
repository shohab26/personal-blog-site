import { esc, siteOrigin } from '@/lib/format';
import { publishedPosts } from '@/lib/store';
import config from '@/site.config';

export const dynamic = 'force-static';

export function GET(): Response {
  const base = siteOrigin(config);
  const items = publishedPosts()
    .slice(0, 30)
    .map(
      (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${base}/p/${p.slug}</link>
      <guid isPermaLink="true">${base}/p/${p.slug}</guid>
      <pubDate>${new Date(`${p.date}T09:00:00Z`).toUTCString()}</pubDate>
      ${(p.tags ?? []).map((t) => `<category>${esc(t)}</category>`).join('')}
      <description>${esc(p.summary ?? '')}</description>
    </item>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(config.title)}</title>
    <link>${base}/</link>
    <atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml"/>
    <description>${esc(config.tagline)}</description>
    <language>${esc(config.lang)}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { 'content-type': 'application/rss+xml; charset=utf-8' },
  });
}
