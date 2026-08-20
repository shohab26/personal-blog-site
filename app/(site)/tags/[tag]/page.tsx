import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import PostCard from '@/components/PostCard';
import { accentFor } from '@/lib/format';
import { allTags, publishedPosts } from '@/lib/store';
import config from '@/site.config';

export const dynamicParams = false;

export function generateStaticParams(): { tag: string }[] {
  return allTags(publishedPosts()).map(([tag]) => ({ tag }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>;
}): Promise<Metadata> {
  const { tag } = await params;
  return { title: `#${tag}`, description: `Posts tagged ${tag}.` };
}

export default async function TagPage({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  const tagged = publishedPosts().filter((p) => (p.tags ?? []).includes(tag));
  if (!tagged.length) notFound();

  const accent = config.tagColors[tag] ?? accentFor({ slug: tag, tags: [tag] }, config);

  return (
    <>
      <section className="hero wrap short" style={{ ['--a' as string]: `var(--${accent})` }}>
        <div className="eyebrow">Tag</div>
        <h1>#{tag}</h1>
        <p>
          {tagged.length} post{tagged.length === 1 ? '' : 's'} filed under this topic.{' '}
          <Link className="plain" href="/tags">
            All tags →
          </Link>
        </p>
      </section>

      <section className="sec wrap">
        <div className="grid">
          {tagged.map((p) => (
            <PostCard key={p.slug} post={p} />
          ))}
        </div>
      </section>
    </>
  );
}
