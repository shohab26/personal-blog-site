import type { MetadataRoute } from 'next';

import { siteOrigin } from '@/lib/format';
import { allTags, publishedPosts } from '@/lib/store';
import config from '@/site.config';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteOrigin(config);
  const posts = publishedPosts();

  return [
    { url: `${base}/`, priority: 1 },
    { url: `${base}/archive`, priority: 0.6 },
    { url: `${base}/tags`, priority: 0.5 },
    { url: `${base}/about`, priority: 0.5 },
    ...posts.map((p) => ({
      url: `${base}/p/${p.slug}`,
      lastModified: p.updated ?? p.date,
      priority: 0.8,
    })),
    ...allTags(posts).map(([tag]) => ({ url: `${base}/tags/${tag}`, priority: 0.4 })),
  ];
}
