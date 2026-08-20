import type { Metadata } from 'next';
import Link from 'next/link';

import { accentFor, formatDate } from '@/lib/format';
import { publishedPosts } from '@/lib/store';
import type { Post } from '@/lib/types';
import config from '@/site.config';

export const metadata: Metadata = {
  title: 'Archive',
  description: `Every post by ${config.author}, grouped by year.`,
};

export default function ArchivePage() {
  const posts = publishedPosts();

  const byYear = new Map<string, Post[]>();
  for (const p of posts) {
    const year = p.date?.slice(0, 4) || 'Undated';
    const list = byYear.get(year) ?? [];
    list.push(p);
    byYear.set(year, list);
  }
  const years = [...byYear.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));

  return (
    <>
      <section className="hero wrap short">
        <div className="eyebrow">Archive</div>
        <h1>
          Everything, <em>in order</em>.
        </h1>
        <p>
          {posts.length} post{posts.length === 1 ? '' : 's'} across {years.length} year
          {years.length === 1 ? '' : 's'}.
        </p>
      </section>

      <section className="sec wrap">
        {years.length === 0 ? (
          <div className="empty">
            <strong>Nothing here yet.</strong>
          </div>
        ) : (
          years.map(([year, list]) => (
            <div className="year" key={year}>
              <div className="year-label">
                {year}
                <span>{list.length}</span>
              </div>
              <ol className="rows">
                {list.map((p) => (
                  <li key={p.slug}>
                    <Link
                      className="row"
                      data-reveal=""
                      style={{ ['--a' as string]: `var(--${accentFor(p, config)})` }}
                      href={`/p/${p.slug}`}
                    >
                      <span className="row-date">
                        {formatDate(p.date, config.locale).replace(/,.*/, '')}
                      </span>
                      <span className="row-title">{p.title}</span>
                      <span className="row-meta">
                        {p.tags?.[0] ? <span className="row-tag">{p.tags[0]}</span> : null}
                        <span>{p.readingMinutes || 1} min</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          ))
        )}
      </section>
    </>
  );
}
