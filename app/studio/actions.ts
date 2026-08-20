'use server';

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { revalidatePath } from 'next/cache';

import { renderArticle } from '@/lib/article';
import * as store from '@/lib/store';
import type { Post, PostKind } from '@/lib/types';
import config from '@/site.config';

export interface ActionResult {
  ok: boolean;
  error?: string;
  post?: Post;
}

/**
 * The Studio only exists in development — every action re-checks, so a stray
 * request in production cannot mutate content even if a route were reachable.
 */
function assertDev(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The Studio is only available in development.');
  }
}

/** Repaint every page that lists posts. */
function refreshSite(slug?: string): void {
  revalidatePath('/');
  revalidatePath('/archive');
  revalidatePath('/tags');
  revalidatePath('/studio');
  if (slug) revalidatePath(`/p/${slug}`);
}

const str = (fd: FormData, key: string): string => String(fd.get(key) ?? '');
const bool = (fd: FormData, key: string): boolean => str(fd, key) === 'true';

/* ---------------------------------------------------------- reading */

export async function listPosts(): Promise<{ posts: Post[]; tags: string[] }> {
  assertDev();
  const posts = store.readIndex();
  return { posts, tags: store.allTags(posts).map(([t]) => t) };
}

/** Markdown source of a written post, so the editor can reopen it. */
export async function getSource(slug: string): Promise<{ source?: string; error?: string }> {
  assertDev();
  const post = store.getPost(slug);
  if (!post) return { error: 'No such post.' };
  if (post.kind !== 'markdown') {
    return { error: 'Uploaded posts are edited by replacing the file.' };
  }
  return { source: store.readSource(post) ?? '' };
}

/** Read an uploaded file and suggest metadata — nothing is saved. */
export async function inspectUpload(formData: FormData): Promise<{
  title?: string;
  summary?: string;
  slug?: string;
  words?: number;
  readingMinutes?: number;
  error?: string;
}> {
  assertDev();
  const file = formData.get('file');
  if (!(file instanceof File)) return { error: 'No file received.' };

  const html = await file.text();
  const info = store.inspectHtml(html);
  return {
    title: info.title,
    summary: info.summary,
    slug: store.slugFrom(info.title, info.docTitle, file.name.replace(/\.html?$/i, '')),
    words: info.words,
    readingMinutes: info.readingMinutes,
  };
}

/** Render Markdown exactly as the published page will look. */
export async function renderPreview(input: {
  body: string;
  title: string;
  summary: string;
  tags: string;
  date: string;
}): Promise<string> {
  assertDev();
  const info = store.inspectMarkdown(input.body);
  const post: Post = {
    slug: 'preview',
    title: input.title || 'Untitled post',
    summary: input.summary,
    tags: store.parseTags(input.tags),
    date: /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : store.today(),
    kind: 'markdown',
    readingMinutes: info.readingMinutes,
    words: info.words,
    lang: config.lang,
  };
  return renderArticle(post, input.body, config);
}

/* ---------------------------------------------------------- images */

const IMAGE_TYPES = /^image\/(png|jpe?g|gif|webp|avif|svg\+xml)$/i;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export async function uploadImage(
  formData: FormData
): Promise<{ url?: string; name?: string; error?: string }> {
  assertDev();
  const file = formData.get('image');
  if (!(file instanceof File)) return { error: 'No image received.' };
  if (!IMAGE_TYPES.test(file.type)) return { error: 'Only image files can be uploaded.' };
  if (file.size > MAX_IMAGE_BYTES) return { error: 'Images must be under 10 MB.' };

  const ext = (path.extname(file.name) || '.png').toLowerCase().slice(0, 6);
  const base = store.slugify(path.basename(file.name, path.extname(file.name)));
  const name = `${base || 'image'}-${crypto.randomBytes(4).toString('hex')}${ext}`;

  fs.mkdirSync(store.PATHS.media, { recursive: true });
  fs.writeFileSync(
    path.join(store.PATHS.media, name),
    Buffer.from(await file.arrayBuffer())
  );

  return { url: `/media/${name}`, name };
}

/* ---------------------------------------------------------- writing */

function metaFrom(fd: FormData, info: { words: number; readingMinutes: number }, existing?: Post) {
  return {
    summary: (fd.get('summary') !== null ? str(fd, 'summary') : existing?.summary ?? '').trim(),
    tags: fd.get('tags') !== null ? store.parseTags(str(fd, 'tags')) : existing?.tags ?? [],
    date: /^\d{4}-\d{2}-\d{2}$/.test(str(fd, 'date'))
      ? str(fd, 'date')
      : existing?.date ?? store.today(),
    draft: bool(fd, 'draft'),
    pinned: bool(fd, 'pinned'),
    readingMinutes: info.readingMinutes,
    words: info.words,
    updated: new Date().toISOString(),
  };
}

export async function publishPost(formData: FormData): Promise<ActionResult> {
  assertDev();
  const kind: PostKind = str(formData, 'kind') === 'markdown' ? 'markdown' : 'html';

  let source: string;
  let info: { words: number; readingMinutes: number };
  let docTitle = '';
  let fileTitle = '';
  let filename = '';
  let lang = config.lang;

  if (kind === 'markdown') {
    source = str(formData, 'body');
    if (!source.trim()) return { ok: false, error: 'The post is empty.' };
    info = store.inspectMarkdown(source);
  } else {
    const file = formData.get('file');
    if (!(file instanceof File) || !file.size) {
      return { ok: false, error: 'Please choose an .html file.' };
    }
    if (!/\.html?$/i.test(file.name)) {
      return { ok: false, error: 'Only .html files can be uploaded.' };
    }
    source = await file.text();
    const parsed = store.inspectHtml(source);
    info = parsed;
    docTitle = parsed.docTitle;
    fileTitle = parsed.title;
    filename = file.name.replace(/\.html?$/i, '');
    lang = parsed.lang || config.lang;
  }

  const title = (str(formData, 'title') || fileTitle).trim();
  if (!title) return { ok: false, error: 'A title is required.' };

  const slug = store.uniqueSlug(
    str(formData, 'slug') || store.slugFrom(title, docTitle, filename)
  );

  const meta = { ...metaFrom(formData, info), title, kind, lang };

  if (kind === 'markdown' && !meta.summary) {
    // First line of prose makes a serviceable card summary.
    const firstPara = source
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .find((b) => b && !b.startsWith('#') && !b.startsWith('```') && !b.startsWith('!['));
    if (firstPara) meta.summary = firstPara.replace(/[*_`>#[\]]/g, '').slice(0, 220).trim();
  }

  store.savePost({ slug, source, meta });
  refreshSite(slug);
  return { ok: true, post: { ...meta, slug } };
}

export async function updatePost(formData: FormData): Promise<ActionResult> {
  assertDev();
  const currentSlug = str(formData, 'currentSlug');
  const current = store.getPost(currentSlug);
  if (!current) return { ok: false, error: 'No such post.' };

  const kind: PostKind = current.kind === 'markdown' ? 'markdown' : 'html';
  let info = { words: current.words, readingMinutes: current.readingMinutes };
  let lang = current.lang;

  if (kind === 'markdown') {
    const body = str(formData, 'body');
    if (!body.trim()) return { ok: false, error: 'The post is empty.' };
    store.writeSource(current, body);
    info = store.inspectMarkdown(body);
  } else {
    const file = formData.get('file');
    if (file instanceof File && file.size) {
      if (!/\.html?$/i.test(file.name)) {
        return { ok: false, error: 'Only .html files can be uploaded.' };
      }
      const html = await file.text();
      const parsed = store.inspectHtml(html);
      store.writeSource(current, html);
      info = parsed;
      lang = parsed.lang || current.lang;
    }
  }

  const meta = {
    ...metaFrom(formData, info, current),
    title: (str(formData, 'title') || current.title).trim(),
    kind,
    lang,
  };
  store.updateMeta(current.slug, meta);

  // A slug change moves the source file too, so links stay predictable.
  let slug = current.slug;
  const wanted = str(formData, 'slug');
  if (wanted && store.slugify(wanted) !== current.slug) {
    slug = store.uniqueSlug(wanted, current.slug);
    store.renameSlug(current.slug, slug, kind);
  }

  refreshSite(slug);
  revalidatePath(`/p/${current.slug}`);
  return { ok: true, post: { ...meta, slug } };
}

export async function deletePost(slug: string): Promise<ActionResult> {
  assertDev();
  if (!store.getPost(slug)) return { ok: false, error: 'No such post.' };
  store.deletePost(slug);
  refreshSite(slug);
  return { ok: true };
}
