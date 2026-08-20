import { notFound } from 'next/navigation';

import config from '@/site.config';
import { buildDocument } from '@/lib/post';
import * as store from '@/lib/store';

/**
 * Posts are complete HTML documents — their own <html>, <head>, fonts and
 * styles. A React page renders *into* a body, so it cannot host one without
 * pulling it apart. A Route Handler returns the document verbatim instead,
 * with only the navigation chrome woven in.
 */
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return store.publishedPosts().map((p) => ({ slug: p.slug }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
): Promise<Response> {
  const { slug } = await params;
  const post = store.getPost(slug);
  if (!post) notFound();

  const html = buildDocument(post, { config, all: store.readIndex() });
  if (!html) notFound();

  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
}
