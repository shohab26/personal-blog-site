/** How a post's source is stored. */
export type PostKind = 'html' | 'markdown';

/** Accent colours available to posts and tags. */
export type Accent = 'amber' | 'blue' | 'teal' | 'violet' | 'rose';

/** One entry in content/posts.json. */
export interface Post {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  /** ISO date, YYYY-MM-DD. */
  date: string;
  kind: PostKind;
  draft?: boolean;
  pinned?: boolean;
  readingMinutes: number;
  words: number;
  lang?: string;
  /** ISO timestamp of the last edit. */
  updated?: string;
}

/** Metadata read out of a source document. */
export interface Inspection {
  title: string;
  docTitle: string;
  summary: string;
  words: number;
  readingMinutes: number;
  lang: string;
}

export interface SiteLink {
  label: string;
  href: string;
}

export interface SiteConfig {
  title: string;
  tagline: string;
  intro: string;
  author: string;
  email: string;
  url: string;
  lang: string;
  locale: string;
  links: SiteLink[];
  tagColors: Record<string, Accent>;
  postsPerPage: number;
}

/** A heading pulled out of a rendered document, for the contents panel. */
export interface Heading {
  level: number;
  id: string;
  text: string;
}
