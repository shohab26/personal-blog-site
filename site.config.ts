import type { SiteConfig } from './lib/types';

// Everything about "you" lives here. Edit freely — the whole site reads from it.
const config: SiteConfig = {
  title: 'Shohab',
  tagline: 'Notes on systems, security, and the things I build.',
  intro:
    'I write visual, self-contained explainers — architecture flows, security models, and the reasoning behind engineering decisions. Every post is a single page you can read end to end.',
  author: 'Shohab Sikder',
  email: 'shohabsikder4057@gmail.com',
  // Used for RSS, sitemap and social cards. Set this to your real domain before deploying.
  url: 'https://example.com',
  lang: 'en',
  locale: 'en',
  links: [
    { label: 'GitHub', href: 'https://github.com/' },
    { label: 'Email', href: 'mailto:shohabsikder4057@gmail.com' },
  ],
  // Accent colours cycle across posts by tag. First match wins.
  tagColors: {
    security: 'violet',
    architecture: 'amber',
    backend: 'teal',
    devops: 'blue',
    notes: 'rose',
  },
  postsPerPage: 24,
};

export default config;
