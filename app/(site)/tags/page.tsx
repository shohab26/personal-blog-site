import type { Metadata } from 'next';
import Link from 'next/link';

import { accentFor } from '@/lib/format';
import { allTags, publishedPosts } from '@/lib/store';
import config from '@/site.config';

export const metadata: Metadata = {
  title: 'Tags',
  description: 'Browse posts by topic.',
};

export default function TagsPage() {
  const posts = publishedPosts();
  const tags = allTags(posts);

  return (
    <>
      <section className="hero wrap short">
        <div className="eyebrow">Tags</div>
        <h1>
          Browse by <em>topic</em>.
        </h1>
        <p>
          {tags.length} tag{tags.length === 1 ? '' : 's'} across {posts.length} post
          {posts.length === 1 ? '' : 's'}.
        </p>
      </section>

      <section className="sec wrap">
        {tags.length === 0 ? (
          <div className="empty">
            <strong>No tags yet.</strong>
            <br />
            Add some when you publish a post.
          </div>
        ) : (
          <div className="tag-cloud">
            {tags.map(([tag, n]) => (
              <Link
                className="tag-card"
                data-reveal=""
                key={tag}
                href={`/tags/${tag}`}
                style={{
                  ['--a' as string]: `var(--${
                    config.tagColors[tag] ?? accentFor({ slug: tag, tags: [tag] }, config)
                  })`,
                }}
              >
                <span className="tag-name">{tag}</span>
                <span className="tag-count">
                  {n} post{n === 1 ? '' : 's'}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
