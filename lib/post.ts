import { renderArticle } from './article';
import { injectPostChrome, relatedPosts } from './chrome';
import * as store from './store';
import type { Post, SiteConfig } from './types';

export interface BuildDocumentOptions {
  config: SiteConfig;
  /** All posts, for prev/next and related. Defaults to the published set. */
  all?: Post[];
}

/**
 * Resolve a post record to the finished page.
 * Uploaded posts are used verbatim; written posts are rendered from
 * Markdown first. Both then get the same navigation chrome.
 *
 * @returns null when the source file is missing.
 */
export function buildDocument(post: Post, options: BuildDocumentOptions): string | null {
  const { config, all = store.publishedPosts() } = options;

  const source = store.readSource(post);
  if (source == null) return null;

  const document = post.kind === 'markdown' ? renderArticle(post, source, config) : source;

  const visible = all.filter((p) => !p.draft);
  const i = visible.findIndex((p) => p.slug === post.slug);

  return injectPostChrome(document, {
    post,
    config,
    prev: i >= 0 ? visible[i + 1] ?? null : null,
    next: i > 0 ? visible[i - 1] ?? null : null,
    related: relatedPosts(post, visible),
  });
}
