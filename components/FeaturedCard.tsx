import Link from 'next/link';

import { accentFor, formatDate } from '@/lib/format';
import type { Post } from '@/lib/types';
import config from '@/site.config';

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export default function FeaturedCard({ post }: { post: Post }) {
  return (
    <Link
      className="featured"
      data-reveal=""
      style={{ ['--a' as string]: `var(--${accentFor(post, config)})` }}
      href={`/p/${post.slug}`}
    >
      <div className="eyebrow">
        {post.pinned ? 'Pinned' : 'Latest'} · {formatDate(post.date, config.locale)}
      </div>
      <h3>{post.title}</h3>
      {post.summary ? <p>{post.summary}</p> : null}
      <span className="read">
        Read the post <Arrow />
      </span>
    </Link>
  );
}
