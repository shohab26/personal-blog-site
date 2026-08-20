import Link from 'next/link';

import { accentFor, formatDate } from '@/lib/format';
import type { Post } from '@/lib/types';
import config from '@/site.config';

export default function PostCard({ post }: { post: Post }) {
  return (
    <Link
      className="card"
      data-reveal=""
      style={{ ['--a' as string]: `var(--${accentFor(post, config)})` }}
      href={`/p/${post.slug}`}
    >
      <div className="kicker">{post.tags?.[0] ?? 'note'}</div>
      <h3>{post.title}</h3>
      {post.summary ? <p>{post.summary}</p> : null}
      <div className="foot">
        <span>{formatDate(post.date, config.locale)}</span>
        <span className="sep">/</span>
        <span>{post.readingMinutes || 1} min read</span>
      </div>
    </Link>
  );
}
