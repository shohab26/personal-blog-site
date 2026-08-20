import type { MetadataRoute } from 'next';

import { siteOrigin } from '@/lib/format';
import config from '@/site.config';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${siteOrigin(config)}/sitemap.xml`,
  };
}
