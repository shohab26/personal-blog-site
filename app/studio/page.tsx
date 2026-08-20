import type { Metadata } from 'next';

import Studio from '@/components/studio/Studio';
import { allTags, readIndex } from '@/lib/store';

export const metadata: Metadata = { title: 'Studio', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default function StudioPage() {
  const posts = readIndex();
  return <Studio initialPosts={posts} initialTags={allTags(posts).map(([t]) => t)} />;
}
