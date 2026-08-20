import fs from 'node:fs';
import path from 'node:path';

import { estimate, inspectMarkdown } from './reading';
import type { Inspection, Post, PostKind } from './types';

export { inspectMarkdown };

/**
 * Paths are built with literal segments so the bundler's static analysis can
 * scope them. Hoisting `process.cwd()` into a variable defeats that and makes
 * it trace the entire project into the server bundle.
 */
export const PATHS = {
  root: process.cwd(),
  content: path.join(process.cwd(), 'content'),
  posts: path.join(process.cwd(), 'content', 'posts'),
  media: path.join(process.cwd(), 'public', 'media'),
  index: path.join(process.cwd(), 'content', 'posts.json'),
  public: path.join(process.cwd(), 'public'),
} as const;

function ensureDirs(): void {
  for (const dir of [PATHS.content, PATHS.posts, PATHS.media]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/* ---------------------------------------------------------- index I/O */

export function readIndex(): Post[] {
  if (!fs.existsSync(PATHS.index)) return [];
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(PATHS.index, 'utf8'));
    if (!Array.isArray(parsed)) return [];
    // Records written before `kind` existed are uploaded HTML.
    return parsed.map((p: Post) => ({ ...p, kind: p.kind ?? 'html' }));
  } catch {
    // A malformed index shouldn't destroy the archive — back it up loudly.
    const backup = `${PATHS.index}.broken-${Date.now()}`;
    fs.copyFileSync(PATHS.index, backup);
    console.error(`posts.json was unreadable. Copied to ${backup} and starting fresh.`);
    return [];
  }
}

export function writeIndex(posts: Post[]): Post[] {
  ensureDirs();
  const sorted = [...posts].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  fs.writeFileSync(PATHS.index, JSON.stringify(sorted, null, 2) + '\n');
  return sorted;
}

/** Published posts only, newest first. */
export function publishedPosts(): Post[] {
  return readIndex().filter((p) => !p.draft);
}

export function getPost(slug: string): Post | null {
  return readIndex().find((p) => p.slug === slug) ?? null;
}

/* ---------------------------------------------------------- sources */

/** Uploaded documents are `.html`; posts written in the Studio are `.md`. */
export function postFile(slug: string, kind: PostKind = 'html'): string {
  return path.join(PATHS.posts, `${slug}.${kind === 'markdown' ? 'md' : 'html'}`);
}

export function sourceFile(post: Pick<Post, 'slug' | 'kind'>): string {
  return postFile(post.slug, post.kind);
}

export function readSource(post: Pick<Post, 'slug' | 'kind'>): string | null {
  const file = sourceFile(post);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

/* ---------------------------------------------------------- slugs */

/**
 * ASCII-only slugs — a Bengali or emoji title still needs a readable URL,
 * so anything outside [a-z0-9] is dropped and the caller falls back.
 * Returns '' when nothing usable survives.
 */
export function slugify(input: unknown): string {
  return String(input ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['"’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    // Trim to whole words rather than cutting one in half.
    .replace(/^(.{0,64})(-.*)?$/s, '$1')
    .replace(/-+$/, '');
}

/**
 * First candidate that yields a usable slug wins; a timestamp is the last resort.
 * Pass the title, then the <title> tag, then the filename.
 */
export function slugFrom(...candidates: unknown[]): string {
  for (const c of candidates) {
    const s = slugify(c);
    if (s.length >= 2) return s;
  }
  return `post-${Date.now().toString(36)}`;
}

/** Returns a slug not already taken, ignoring `exceptSlug` (for edits). */
export function uniqueSlug(desired: unknown, exceptSlug: string | null = null): string {
  const taken = new Set(readIndex().map((p) => p.slug).filter((s) => s !== exceptSlug));
  const base = slugify(desired) || slugFrom(desired);
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/* ---------------------------------------------------------- introspection */

const stripTags = (s: string): string =>
  String(s)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Pull sensible defaults out of an uploaded document so the Studio form
 * arrives pre-filled instead of blank.
 */
export function inspectHtml(html: string): Inspection {
  const withoutNoise = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const h1 = withoutNoise.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const metaDesc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i);

  // First substantial paragraph after the heading makes a good summary.
  let summary = metaDesc ? stripTags(metaDesc[1]) : '';
  if (!summary) {
    const paras = [...withoutNoise.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((m) => stripTags(m[1]))
      .filter((t) => t.length > 40);
    summary = paras[0] ?? '';
  }
  if (summary.length > 260) summary = summary.slice(0, 257).trimEnd() + '…';

  const text = stripTags(withoutNoise.replace(/<head[\s\S]*?<\/head>/i, ' '));
  const { words, readingMinutes } = estimate(text);
  const lang = html.match(/<html[^>]+lang=["']([^"']+)["']/i)?.[1] ?? '';

  let title = h1 ? stripTags(h1[1]) : '';
  if (!title && titleTag) title = stripTags(titleTag[1]);

  return {
    title: title || 'Untitled post',
    docTitle: titleTag ? stripTags(titleTag[1]) : '',
    summary,
    words,
    readingMinutes,
    lang,
  };
}

/* ---------------------------------------------------------- mutations */

export function savePost(args: { slug: string; source: string; meta: Omit<Post, 'slug'> }): Post[] {
  ensureDirs();
  fs.writeFileSync(postFile(args.slug, args.meta.kind), args.source);
  const posts = readIndex();
  const i = posts.findIndex((p) => p.slug === args.slug);
  if (i >= 0) posts[i] = { ...posts[i], ...args.meta, slug: args.slug };
  else posts.push({ ...args.meta, slug: args.slug });
  return writeIndex(posts);
}

export function writeSource(post: Pick<Post, 'slug' | 'kind'>, source: string): void {
  ensureDirs();
  fs.writeFileSync(postFile(post.slug, post.kind), source);
}

export function updateMeta(slug: string, meta: Partial<Post>): Post | null {
  const posts = readIndex();
  const i = posts.findIndex((p) => p.slug === slug);
  if (i < 0) return null;
  posts[i] = { ...posts[i], ...meta };
  writeIndex(posts);
  return posts[i];
}

export function renameSlug(oldSlug: string, newSlug: string, kind: PostKind = 'html'): void {
  if (oldSlug === newSlug) return;
  const from = postFile(oldSlug, kind);
  if (fs.existsSync(from)) fs.renameSync(from, postFile(newSlug, kind));
  const posts = readIndex();
  const i = posts.findIndex((p) => p.slug === oldSlug);
  if (i >= 0) {
    posts[i].slug = newSlug;
    writeIndex(posts);
  }
}

export function deletePost(slug: string): void {
  // Remove whichever source exists — the record may predate `kind`.
  for (const kind of ['html', 'markdown'] as const) {
    const file = postFile(slug, kind);
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  writeIndex(readIndex().filter((p) => p.slug !== slug));
}

/* ---------------------------------------------------------- helpers */

export function allTags(posts: Post[] = publishedPosts()): [string, number][] {
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of p.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function parseTags(raw: unknown): string[] {
  return String(raw ?? '')
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .filter((t, i, arr) => arr.indexOf(t) === i)
    .slice(0, 6);
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
