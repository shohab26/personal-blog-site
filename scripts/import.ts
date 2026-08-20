/**
 * Import one or more HTML files from the terminal.
 *   npm run import -- post.html --tags security,architecture
 *   npm run import -- ./drafts/*.html --draft
 *
 * Metadata is read out of each document; flags override it.
 * Posts written in the Studio are Markdown and don't go through here.
 */
import fs from 'node:fs';
import path from 'node:path';

import * as store from '../lib/store';

type Flags = Record<string, string | boolean>;

const argv = process.argv.slice(2);
const files: string[] = [];
const flags: Flags = {};

for (let i = 0; i < argv.length; i++) {
  const arg = argv[i];
  if (arg.startsWith('--')) {
    const [key, inline] = arg.slice(2).split('=');
    if (inline !== undefined) flags[key] = inline;
    else if (argv[i + 1] && !argv[i + 1].startsWith('--')) flags[key] = argv[++i];
    else flags[key] = true;
  } else {
    files.push(arg);
  }
}

if (!files.length) {
  console.error(
    'Usage: npm run import -- <file.html…> [--title T] [--tags a,b] [--date YYYY-MM-DD] [--draft]'
  );
  process.exit(1);
}

const flag = (key: string): string => (typeof flags[key] === 'string' ? (flags[key] as string) : '');

let added = 0;
for (const file of files) {
  const abs = path.resolve(file);
  if (!fs.existsSync(abs)) {
    console.error(`  ! ${file}: not found`);
    continue;
  }

  const html = fs.readFileSync(abs, 'utf8');
  const info = store.inspectHtml(html);
  const title = flag('title') || info.title;
  const slug = store.uniqueSlug(
    flag('slug') || store.slugFrom(title, info.docTitle, path.basename(abs, path.extname(abs)))
  );

  store.savePost({
    slug,
    source: html,
    meta: {
      title,
      summary: flags.summary !== undefined ? flag('summary') : info.summary,
      tags: store.parseTags(flag('tags')),
      date: /^\d{4}-\d{2}-\d{2}$/.test(flag('date')) ? flag('date') : store.today(),
      draft: flags.draft === true || flags.draft === 'true',
      kind: 'html',
      readingMinutes: info.readingMinutes,
      words: info.words,
      lang: info.lang,
      updated: new Date().toISOString(),
    },
  });

  console.log(`  + ${title}\n      /p/${slug}  ·  ${info.readingMinutes} min  ·  ${info.words} words`);
  added++;
}

console.log(`\n  Imported ${added} post${added === 1 ? '' : 's'}.\n`);
