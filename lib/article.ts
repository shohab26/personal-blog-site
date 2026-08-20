import { marked } from 'marked';

import { accentHexFor, esc, formatDate } from './format';
import type { Heading, Post, SiteConfig } from './types';

/* ============================================================
   Written posts.
   Uploaded files arrive as complete documents. Posts written in
   the Studio are Markdown, so we render them into an equivalent
   standalone document — same dark palette, same fonts — and they
   then travel through exactly the same pipeline.
   ============================================================ */

/* eslint-disable @typescript-eslint/no-explicit-any */
marked.use({
  gfm: true,
  breaks: false,
  renderer: {
    // Headings get anchors so the table of contents can link to them.
    heading(this: any, { tokens, depth }: any) {
      const text = this.parser.parseInline(tokens);
      const id = slugHeading(text);
      return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-label="Link to this section">#</a>${text}</h${depth}>\n`;
    },
    // Images become figures so captions render properly.
    image({ href, title, text }: any) {
      const cap = title || text;
      return `<figure><img src="${esc(href)}" alt="${esc(text || '')}" loading="lazy">${
        cap ? `<figcaption>${esc(cap)}</figcaption>` : ''
      }</figure>`;
    },
    link(this: any, { href, title, tokens }: any) {
      const text = this.parser.parseInline(tokens);
      const external = /^https?:\/\//i.test(href);
      return `<a href="${esc(href)}"${title ? ` title="${esc(title)}"` : ''}${
        external ? ' target="_blank" rel="noopener noreferrer"' : ''
      }>${text}</a>`;
    },
  },
});

export function slugHeading(html: string): string {
  return (
    String(html)
      .replace(/<[^>]*>/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'section'
  );
}

/** Pull an outline out of rendered HTML for the floating contents panel. */
export function extractHeadings(html: string): Heading[] {
  const out: Heading[] = [];
  const re = /<h([23])[^>]*\bid=["']([^"']+)["'][^>]*>([\s\S]*?)<\/h\1>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const text = m[3]
      .replace(/<a class="anchor"[\s\S]*?<\/a>/i, '')
      .replace(/<[^>]*>/g, '')
      .trim();
    if (text) out.push({ level: Number(m[1]), id: m[2], text });
  }
  return out;
}

export function markdownToHtml(md: string): string {
  return marked.parse(String(md ?? '')) as string;
}

/* ---------------------------------------------------------- the document */

export function renderArticle(post: Post, markdown: string, config: SiteConfig): string {
  const accent = accentHexFor(post, config);
  const bodyHtml = markdownToHtml(markdown);

  return `<!DOCTYPE html>
<html lang="${esc(post.lang || config.lang || 'en')}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(post.title)}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;450;500;600&family=JetBrains+Mono:wght@400;500&family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap');

:root{
  --bg:#070C13; --panel:#0E1723; --panel-2:#111C2A;
  --line:#1B2838; --line-lit:#2C4058;
  --text:#E8EDF4; --dim:#C2CEDC; --muted:#7E90A6; --muted-2:#55677C;
  --a:${accent};
  --mono:'JetBrains Mono',ui-monospace,monospace;
  --display:'Space Grotesk',sans-serif;
  --body:'Inter','Noto Sans Bengali',system-ui,sans-serif;
}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth; scroll-padding-top:80px}
body{
  background:var(--bg); color:var(--text);
  font-family:var(--body); font-size:17px; line-height:1.75;
  -webkit-font-smoothing:antialiased;
  padding:0 20px 120px;
}
body::before{
  content:''; position:fixed; inset:0; pointer-events:none; z-index:0;
  background:
    radial-gradient(ellipse 900px 520px at 10% -6%, color-mix(in srgb, var(--a) 13%, transparent), transparent 62%),
    radial-gradient(ellipse 800px 500px at 92% 6%, rgba(90,169,230,.07), transparent 58%);
}
.doc{position:relative; z-index:1; max-width:720px; margin:0 auto}

/* ---------------- header ---------------- */
.head{padding:72px 0 0}
.kicker{
  font-family:var(--mono); font-size:11.5px; letter-spacing:.2em; text-transform:uppercase;
  color:var(--a); display:flex; align-items:center; gap:11px; flex-wrap:wrap; margin-bottom:22px;
}
.kicker::before{content:''; width:22px; height:1px; background:var(--a); opacity:.8}
h1{
  font-family:var(--display); font-weight:700;
  font-size:clamp(31px,5.2vw,50px); line-height:1.09; letter-spacing:-.026em;
  background:linear-gradient(178deg,#FFFFFF 14%,#A9BACE 98%);
  -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent;
}
.lede{
  margin-top:20px; font-size:19px; line-height:1.68; color:var(--dim);
  font-weight:450;
}
.byline{
  margin-top:28px; padding-bottom:34px; border-bottom:1px solid var(--line);
  display:flex; flex-wrap:wrap; align-items:center; gap:10px;
  font-family:var(--mono); font-size:12px; color:var(--muted-2);
}
.byline .who{color:var(--dim)}
.byline .sep{opacity:.4}

/* ---------------- prose ---------------- */
.prose{padding-top:12px}
.prose > * + *{margin-top:24px}
.prose h2, .prose h3, .prose h4{
  font-family:var(--display); color:var(--text); letter-spacing:-.014em; line-height:1.28;
  position:relative;
}
.prose h2{font-size:26px; font-weight:700; margin-top:56px}
.prose h3{font-size:20px; font-weight:600; margin-top:42px}
.prose h4{font-size:17px; font-weight:600; margin-top:34px; color:var(--dim)}
.prose h2 + *, .prose h3 + *, .prose h4 + *{margin-top:14px}
.anchor{
  position:absolute; left:-24px; top:0; width:24px;
  color:var(--a); opacity:0; text-decoration:none; font-weight:400;
  transition:opacity .18s ease;
}
h2:hover .anchor, h3:hover .anchor, h4:hover .anchor{opacity:.55}
.anchor:hover{opacity:1 !important}
@media (max-width:820px){ .anchor{display:none} }

.prose p{color:var(--dim)}
.prose strong{color:var(--text); font-weight:600}
.prose em{color:var(--text)}
.prose a{
  color:var(--a); text-decoration:none;
  border-bottom:1px solid color-mix(in srgb, var(--a) 36%, transparent);
  transition:border-color .18s ease;
}
.prose a:hover{border-bottom-color:var(--a)}

.prose ul, .prose ol{padding-left:26px; color:var(--dim)}
.prose li + li{margin-top:9px}
.prose li::marker{color:var(--a)}
.prose ul ul, .prose ol ol, .prose ul ol, .prose ol ul{margin-top:9px}

.prose blockquote{
  border-left:2px solid var(--a); padding:4px 0 4px 22px;
  color:var(--text); font-size:18.5px; line-height:1.68;
}
.prose blockquote p{color:var(--text)}
.prose blockquote > * + *{margin-top:14px}

.prose code{
  font-family:var(--mono); font-size:.87em;
  background:var(--panel-2); border:1px solid var(--line);
  padding:2px 6px; border-radius:5px; color:#F0D9A8;
}
.prose pre{
  background:var(--panel); border:1px solid var(--line);
  border-radius:12px; padding:20px 22px; overflow-x:auto;
  font-size:14px; line-height:1.62;
}
.prose pre code{
  background:none; border:0; padding:0; font-size:inherit; color:var(--dim);
}
.prose pre::-webkit-scrollbar{height:9px}
.prose pre::-webkit-scrollbar-thumb{background:var(--line-lit); border-radius:99px}

.prose figure{margin-top:34px}
.prose img{
  max-width:100%; height:auto; display:block;
  border-radius:12px; border:1px solid var(--line);
}
.prose figcaption{
  margin-top:11px; font-size:13.5px; color:var(--muted-2); text-align:center;
  font-family:var(--mono);
}

.prose hr{
  border:0; height:1px; margin:52px 0;
  background:linear-gradient(90deg, transparent, var(--line-lit), transparent);
}

.prose table{
  width:100%; border-collapse:collapse; font-size:15px; display:block; overflow-x:auto;
}
.prose th, .prose td{
  border:1px solid var(--line); padding:11px 14px; text-align:left; color:var(--dim);
}
.prose th{
  background:var(--panel); color:var(--text); font-weight:600;
  font-family:var(--display); font-size:14px;
}
.prose tbody tr:nth-child(even) td{background:rgba(255,255,255,.014)}

.prose input[type=checkbox]{margin-right:8px; accent-color:var(--a)}
.prose li:has(> input[type=checkbox]){list-style:none; margin-left:-22px}

@media (max-width:720px){
  body{font-size:16px}
  .head{padding-top:48px}
  .lede{font-size:17px}
  .prose h2{font-size:23px; margin-top:44px}
}
@media (prefers-reduced-motion: reduce){ html{scroll-behavior:auto} }
</style>
</head>
<body>
<div class="doc">
  <header class="head">
    ${
      (post.tags || []).length
        ? `<div class="kicker">${(post.tags || []).map((t) => esc(t)).join(' · ')}</div>`
        : ''
    }
    <h1>${esc(post.title)}</h1>
    ${post.summary ? `<p class="lede">${esc(post.summary)}</p>` : ''}
    <div class="byline">
      <span class="who">${esc(config.author)}</span>
      <span class="sep">·</span>
      <span>${esc(formatDate(post.date, config.locale))}</span>
      <span class="sep">·</span>
      <span>${post.readingMinutes || 1} min read</span>
    </div>
  </header>
  <article class="prose">
${bodyHtml}
  </article>
</div>
</body>
</html>`;
}
