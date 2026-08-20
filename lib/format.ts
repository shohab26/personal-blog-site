import type { Accent, Post, SiteConfig } from './types';

/** Escape text for interpolation into raw HTML strings. */
export const esc = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const PALETTE: Accent[] = ['amber', 'blue', 'teal', 'violet', 'rose'];

export const ACCENT_HEX: Record<Accent, string> = {
  amber: '#F2A93C',
  blue: '#5AA9E6',
  teal: '#43CBB4',
  violet: '#A98DF0',
  rose: '#EE7A82',
};

/** Deterministic accent: an explicit tag mapping first, else a stable hash. */
export function accentFor(
  post: Pick<Post, 'slug' | 'tags'>,
  config: Pick<SiteConfig, 'tagColors'>
): Accent {
  for (const tag of post.tags ?? []) {
    const mapped = config.tagColors?.[tag];
    if (mapped) return mapped;
  }
  let h = 0;
  for (const ch of post.slug ?? '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function accentHexFor(
  post: Pick<Post, 'slug' | 'tags'>,
  config: Pick<SiteConfig, 'tagColors'>
): string {
  return ACCENT_HEX[accentFor(post, config)];
}

export function formatDate(iso: string, locale = 'en'): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** Trailing-slash-free site origin, for canonical URLs and feeds. */
export const siteOrigin = (config: Pick<SiteConfig, 'url'>): string =>
  String(config.url ?? '').replace(/\/+$/, '');
