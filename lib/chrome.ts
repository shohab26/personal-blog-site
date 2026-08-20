import { slugHeading } from './article';
import { accentHexFor, esc, formatDate, siteOrigin } from './format';
import type { Heading, Post, SiteConfig } from './types';

/* ============================================================
   Post chrome.
   A post is a complete, self-contained document — either one the
   author uploaded or one rendered from Markdown. Neither is
   restyled. Instead a navigation layer is woven around it:
   a top bar, contents panel, tags, sharing, and related reading.
   Every selector is prefixed `pp-` so it cannot collide.
   ============================================================ */

/**
 * Give h2/h3 stable ids so the contents panel can link to them.
 * Uploaded documents rarely have ids; written ones already do.
 */
export function ensureHeadingIds(html: string): { html: string; headings: Heading[] } {
  const seen = new Set<string>();
  const headings: Heading[] = [];

  const out = html.replace(
    /<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi,
    (whole: string, level: string, attrs = '', inner: string) => {
      const text = inner
        .replace(/<a class="anchor"[\s\S]*?<\/a>/i, '')
        .replace(/<[^>]*>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!text) return whole;

      const existing = (attrs || '').match(/\bid=["']([^"']+)["']/i);
      let id = existing ? existing[1] : slugHeading(text);
      while (seen.has(id)) id = `${id}-2`;
      seen.add(id);

      headings.push({ level: Number(level), id, text });
      if (existing) return whole;
      return `<h${level}${attrs || ''} id="${id}">${inner}</h${level}>`;
    }
  );

  return { html: out, headings };
}

/** Posts sharing the most tags, newest first. Never includes the post itself. */
export function relatedPosts(post: Post, all: Post[], limit = 3): Post[] {
  const tags = new Set(post.tags ?? []);
  if (!tags.size) return [];
  return all
    .filter((p) => p.slug !== post.slug && !p.draft)
    .map((p) => ({ p, score: (p.tags || []).filter((t) => tags.has(t)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.p.date < b.p.date ? 1 : -1))
    .slice(0, limit)
    .map((x) => x.p);
}

/* ---------------------------------------------------------- markup */

const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-7 8 8.2 12h-6.4l-5-7.3L5.9 22H2.8l7.5-8.6L2.4 2h6.6l4.5 6.7L18.9 2Zm-1.1 18h1.7L7.3 3.8H5.5L17.8 20Z"/></svg>',
  in: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.05c.53-.95 1.83-1.95 3.76-1.95C21.6 8.75 23 11 23 14.5V21h-4v-5.8c0-1.4-.03-3.2-2-3.2-2 0-2.3 1.5-2.3 3.1V21h-4V9Z"/></svg>',
};

export interface ChromeOptions {
  post: Post;
  config: SiteConfig;
  prev?: Post | null;
  next?: Post | null;
  related?: Post[];
}

export function injectPostChrome(html: string, opts: ChromeOptions): string {
  const { post, config, prev = null, next = null, related = [] } = opts;
  const accent = accentHexFor(post, config);
  const withIds = ensureHeadingIds(html);
  const headings = withIds.headings;
  const hasToc = headings.length >= 3;
  const shareUrl = `${siteOrigin(config)}/p/${post.slug}/`;

  const style = `
<style id="pp-chrome">
  :root{ --pp-a:${accent}; }
  #pp-bar,#pp-toc,#pp-foot,#pp-sharepop{
    font-family:'Inter','Noto Sans Bengali',system-ui,sans-serif;
    -webkit-font-smoothing:antialiased;
  }

  /* ---------- top bar ---------- */
  #pp-bar{
    position:fixed; top:0; left:0; right:0; z-index:2147483000;
    height:54px; display:flex; align-items:center; gap:12px;
    padding:0 clamp(12px,3.5vw,26px);
    font-size:13px; color:#B4C1D2;
    background:rgba(8,13,20,.74);
    backdrop-filter:blur(16px) saturate(150%);
    -webkit-backdrop-filter:blur(16px) saturate(150%);
    border-bottom:1px solid rgba(255,255,255,.07);
  }
  #pp-bar a{color:inherit; text-decoration:none}
  .pp-btn{
    display:inline-flex; align-items:center; justify-content:center; gap:7px;
    height:33px; padding:0 12px; border-radius:99px;
    border:1px solid rgba(255,255,255,.09); background:none;
    color:#B4C1D2; font:inherit; font-size:12.5px; cursor:pointer;
    transition:background .18s ease,color .18s ease,border-color .18s ease;
    white-space:nowrap;
  }
  .pp-btn:hover{color:#fff; background:rgba(255,255,255,.07); border-color:rgba(255,255,255,.17)}
  .pp-btn svg{width:14px; height:14px; flex:0 0 auto}
  .pp-btn.pp-icon{width:33px; padding:0}
  #pp-back{padding-left:9px}
  #pp-crumb{
    flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
    color:#7E8FA4; font-size:12.5px;
  }
  #pp-crumb b{color:#E8EDF4; font-weight:500}
  #pp-crumb .pp-sep{opacity:.45; padding:0 2px}
  #pp-progress{
    position:absolute; left:0; bottom:-1px; height:2px; width:0%;
    background:linear-gradient(90deg,var(--pp-a),#fff);
    box-shadow:0 0 10px var(--pp-a); transition:width .1s linear;
  }
  #pp-spacer{height:54px}

  /* ---------- share popover ---------- */
  #pp-sharepop{
    position:fixed; top:56px; right:clamp(12px,3.5vw,26px); z-index:2147483001;
    background:#111C2A; border:1px solid #2C4058; border-radius:12px;
    padding:6px; min-width:186px;
    box-shadow:0 20px 50px -18px rgba(0,0,0,.8);
    display:none;
  }
  #pp-sharepop.pp-open{display:block; animation:pp-pop .16s ease}
  @keyframes pp-pop{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:none}}
  #pp-sharepop button,#pp-sharepop a{
    display:flex; align-items:center; gap:10px; width:100%;
    padding:9px 11px; border:0; border-radius:8px; background:none;
    color:#B4C1D2; font:inherit; font-size:13px; cursor:pointer; text-align:left;
    text-decoration:none; transition:background .15s ease,color .15s ease;
  }
  #pp-sharepop button:hover,#pp-sharepop a:hover{background:rgba(255,255,255,.06); color:#fff}
  #pp-sharepop svg{width:15px; height:15px; flex:0 0 auto; opacity:.75}

  /* ---------- contents ---------- */
  #pp-toc{
    position:fixed; top:54px; right:0; bottom:0; width:262px; z-index:2147482999;
    padding:30px 24px 40px 8px; overflow-y:auto;
    display:none;
  }
  #pp-toc .pp-toc-h{
    font-family:'JetBrains Mono',monospace; font-size:10px; letter-spacing:.17em;
    text-transform:uppercase; color:#55677C; margin-bottom:14px;
  }
  #pp-toc ol{list-style:none; margin:0; padding:0; border-left:1px solid rgba(255,255,255,.08)}
  #pp-toc li{margin:0}
  #pp-toc a{
    display:block; padding:6px 0 6px 15px; margin-left:-1px;
    border-left:1px solid transparent;
    color:#7E8FA4; font-size:12.5px; line-height:1.45; text-decoration:none;
    transition:color .18s ease,border-color .18s ease;
  }
  #pp-toc a:hover{color:#E8EDF4}
  #pp-toc a.pp-on{color:var(--pp-a); border-left-color:var(--pp-a)}
  #pp-toc li.pp-l3 a{padding-left:27px; font-size:12px}
  @media (min-width:1340px){
    #pp-toc{display:block}
    #pp-toc-toggle{display:none}
  }
  /* Narrow screens open the same list as a panel from the bar. */
  @media (max-width:1339px){
    #pp-toc.pp-open{
      display:block; top:54px; right:auto; left:0; width:100%; bottom:auto;
      max-height:min(62vh,460px);
      background:rgba(10,16,24,.97);
      backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px);
      border-bottom:1px solid rgba(255,255,255,.09);
      padding:22px clamp(14px,4vw,26px) 26px;
    }
    #pp-toc.pp-open ol{max-width:720px; margin:0 auto}
  }
  #pp-toc::-webkit-scrollbar{width:7px}
  #pp-toc::-webkit-scrollbar-thumb{background:rgba(255,255,255,.1); border-radius:99px}

  /* ---------- footer ---------- */
  #pp-foot{max-width:720px; margin:80px auto 0; padding:0 20px 90px}
  #pp-foot .pp-rule{
    height:1px; background:linear-gradient(90deg,transparent,rgba(255,255,255,.13),transparent);
    margin-bottom:32px;
  }
  #pp-foot .pp-tags{display:flex; flex-wrap:wrap; gap:8px; margin-bottom:26px}
  #pp-foot .pp-tags a{
    font-family:'JetBrains Mono',monospace; font-size:11.5px; color:#7E8FA4;
    border:1px solid rgba(255,255,255,.09); background:rgba(255,255,255,.02);
    padding:6px 13px; border-radius:99px; text-decoration:none;
    transition:color .18s ease,border-color .18s ease;
  }
  #pp-foot .pp-tags a:hover{color:var(--pp-a); border-color:color-mix(in srgb,var(--pp-a) 45%,transparent)}
  #pp-foot .pp-sharerow{
    display:flex; flex-wrap:wrap; align-items:center; gap:9px; margin-bottom:34px;
    font-size:13px; color:#55677C;
  }
  #pp-foot .pp-sharerow span{margin-right:3px}
  #pp-foot .pp-sharerow a,#pp-foot .pp-sharerow button{
    display:inline-flex; align-items:center; justify-content:center;
    width:34px; height:34px; border-radius:9px;
    border:1px solid rgba(255,255,255,.09); background:rgba(255,255,255,.02);
    color:#7E8FA4; cursor:pointer; text-decoration:none;
    transition:color .18s ease,border-color .18s ease,background .18s ease;
  }
  #pp-foot .pp-sharerow a:hover,#pp-foot .pp-sharerow button:hover{
    color:var(--pp-a); border-color:color-mix(in srgb,var(--pp-a) 45%,transparent);
    background:rgba(255,255,255,.05);
  }
  #pp-foot .pp-sharerow svg{width:15px; height:15px}

  #pp-foot .pp-more-h{
    font-family:'JetBrains Mono',monospace; font-size:10.5px; letter-spacing:.17em;
    text-transform:uppercase; color:#55677C; margin-bottom:15px;
  }
  #pp-foot .pp-nav{display:flex; flex-wrap:wrap; gap:12px}
  #pp-foot .pp-nav a{
    flex:1 1 220px; display:block; text-decoration:none;
    padding:17px 19px; border-radius:13px;
    border:1px solid rgba(255,255,255,.08); background:rgba(255,255,255,.022);
    transition:border-color .24s ease,background .24s ease,transform .24s ease;
  }
  #pp-foot .pp-nav a:hover{
    border-color:color-mix(in srgb,var(--pp-a) 42%,transparent);
    background:rgba(255,255,255,.045); transform:translateY(-2px);
  }
  #pp-foot .pp-dir{
    font-family:'JetBrains Mono',monospace; font-size:10px; letter-spacing:.16em;
    text-transform:uppercase; color:var(--pp-a); margin-bottom:8px; display:block;
  }
  #pp-foot .pp-t{
    font-family:'Space Grotesk',sans-serif; font-weight:600; font-size:15px;
    color:#E8EDF4; line-height:1.38; display:block;
  }
  #pp-foot .pp-nav a.pp-next{text-align:right}
  #pp-foot .pp-home{margin-top:34px; text-align:center; font-size:13px; color:#55677C}
  #pp-foot .pp-home a{color:var(--pp-a); text-decoration:none}
  #pp-foot .pp-home a:hover{text-decoration:underline}

  @media (prefers-reduced-motion:reduce){
    #pp-progress,#pp-foot .pp-nav a,#pp-sharepop.pp-open{transition:none; animation:none}
  }
  @media print{#pp-bar,#pp-spacer,#pp-toc,#pp-foot,#pp-sharepop{display:none !important}}
</style>`;

  const tocMarkup = hasToc
    ? `<nav id="pp-toc" aria-label="Contents">
  <div class="pp-toc-h">Contents</div>
  <ol>
    ${headings
      .map(
        (h) =>
          `<li class="pp-l${h.level}"><a href="#${esc(h.id)}">${esc(h.text)}</a></li>`
      )
      .join('\n    ')}
  </ol>
</nav>`
    : '';

  const bar = `
<div id="pp-spacer"></div>
<div id="pp-bar">
  <a id="pp-back" class="pp-btn" href="/">${ICON.back}${esc(config.title)}</a>
  <span id="pp-crumb"><b>${esc(post.title)}</b><span class="pp-sep">·</span>${esc(
    formatDate(post.date, config.locale)
  )}<span class="pp-sep">·</span>${post.readingMinutes || 1} min</span>
  ${hasToc ? `<button id="pp-toc-toggle" class="pp-btn pp-icon" type="button" aria-expanded="false" aria-label="Contents">${ICON.list}</button>` : ''}
  <button id="pp-share-toggle" class="pp-btn" type="button" aria-expanded="false">${ICON.share}<span>Share</span></button>
  <div id="pp-progress"></div>
</div>
${tocMarkup}
<div id="pp-sharepop" role="menu">
  <button type="button" data-pp-copy>${ICON.link}Copy link</button>
  <a href="https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(post.title)}" target="_blank" rel="noopener">${ICON.x}Share on X</a>
  <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}" target="_blank" rel="noopener">${ICON.in}Share on LinkedIn</a>
</div>`;

  const linkCard = (p: Post | null, dir: string, label: string): string =>
    p
      ? `<a class="pp-${dir}" href="/p/${esc(p.slug)}">
      <span class="pp-dir">${label}</span>
      <span class="pp-t">${esc(p.title)}</span>
    </a>`
      : '';

  const more = related.length
    ? `<div class="pp-more-h">Related reading</div>
  <div class="pp-nav">${related.map((p) => linkCard(p, 'rel', (p.tags || [])[0] || 'post')).join('')}</div>`
    : prev || next
    ? `<div class="pp-more-h">More posts</div>
  <div class="pp-nav">${linkCard(prev, 'prev', '← Previous')}${linkCard(next, 'next', 'Next →')}</div>`
    : '';

  const foot = `
<div id="pp-foot">
  <div class="pp-rule"></div>
  ${
    (post.tags || []).length
      ? `<div class="pp-tags">${(post.tags || [])
          .map((t) => `<a href="/tags/${esc(t)}">#${esc(t)}</a>`)
          .join('')}</div>`
      : ''
  }
  <div class="pp-sharerow">
    <span>Share</span>
    <button type="button" data-pp-copy aria-label="Copy link">${ICON.link}</button>
    <a href="https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(post.title)}" target="_blank" rel="noopener" aria-label="Share on X">${ICON.x}</a>
    <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}" target="_blank" rel="noopener" aria-label="Share on LinkedIn">${ICON.in}</a>
  </div>
  ${more}
  <p class="pp-home">Written by ${esc(config.author)} · <a href="/">All posts</a> · <a href="/archive">Archive</a></p>
</div>
<script>
(function(){
  var progress = document.getElementById('pp-progress');
  function tick(){
    var h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0) + '%';
  }
  addEventListener('scroll', tick, { passive:true });
  addEventListener('resize', tick);
  tick();

  /* ---- copy link ---- */
  function copyLink(btn){
    var url = location.href;
    var label = btn.getAttribute('data-pp-label');
    var restore = function(){ if (label !== null && btn.lastChild.nodeType === 3) btn.lastChild.textContent = label; };
    var done = function(){
      if (btn.lastChild.nodeType === 3){
        if (label === null) btn.setAttribute('data-pp-label', btn.lastChild.textContent);
        btn.lastChild.textContent = 'Copied';
        setTimeout(function(){ btn.lastChild.textContent = btn.getAttribute('data-pp-label'); }, 1600);
      } else {
        btn.style.color = 'var(--pp-a)';
        setTimeout(function(){ btn.style.color = ''; }, 1600);
      }
    };
    if (navigator.clipboard && location.protocol !== 'file:'){
      navigator.clipboard.writeText(url).then(done, function(){});
    } else {
      var t = document.createElement('textarea');
      t.value = url; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch(e){}
      document.body.removeChild(t);
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-pp-copy]'), function(b){
    b.addEventListener('click', function(){ copyLink(b); });
  });

  /* ---- share popover ---- */
  var shareBtn = document.getElementById('pp-share-toggle');
  var pop = document.getElementById('pp-sharepop');
  if (shareBtn && pop){
    shareBtn.addEventListener('click', function(e){
      e.stopPropagation();
      var open = pop.classList.toggle('pp-open');
      shareBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function(e){
      if (!pop.contains(e.target)){
        pop.classList.remove('pp-open');
        shareBtn.setAttribute('aria-expanded','false');
      }
    });
  }

  /* ---- contents ---- */
  var toc = document.getElementById('pp-toc');
  var tocBtn = document.getElementById('pp-toc-toggle');
  if (toc && tocBtn){
    tocBtn.addEventListener('click', function(e){
      e.stopPropagation();
      var open = toc.classList.toggle('pp-open');
      tocBtn.setAttribute('aria-expanded', String(open));
    });
    toc.addEventListener('click', function(e){
      if (e.target.tagName === 'A') toc.classList.remove('pp-open');
    });
  }
  if (toc){
    var links = Array.prototype.slice.call(toc.querySelectorAll('a'));
    var targets = links.map(function(a){
      return document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
    });
    var highlight = function(){
      var best = -1;
      for (var i = 0; i < targets.length; i++){
        if (targets[i] && targets[i].getBoundingClientRect().top <= 90) best = i;
      }
      links.forEach(function(a, i){ a.classList.toggle('pp-on', i === best); });
    };
    addEventListener('scroll', highlight, { passive:true });
    highlight();
  }

  /* ---- escape closes whatever is open ---- */
  addEventListener('keydown', function(e){
    if (e.key !== 'Escape') return;
    if (pop) { pop.classList.remove('pp-open'); if (shareBtn) shareBtn.setAttribute('aria-expanded','false'); }
    if (toc && tocBtn) { toc.classList.remove('pp-open'); tocBtn.setAttribute('aria-expanded','false'); }
  });
})();
</script>`;

  let out = withIds.html;

  out = out.includes('</head>') ? out.replace('</head>', `${style}\n</head>`) : `${style}\n${out}`;

  const bodyOpen = out.match(/<body[^>]*>/i);
  out = bodyOpen ? out.replace(bodyOpen[0], `${bodyOpen[0]}\n${bar}`) : `${bar}\n${out}`;

  out = out.includes('</body>') ? out.replace('</body>', `${foot}\n</body>`) : `${out}\n${foot}`;

  if (!/<meta[^>]+property=["']og:title["']/i.test(out) && out.includes('</head>')) {
    const og = `<meta property="og:title" content="${esc(post.title)}">
<meta property="og:type" content="article">
<meta property="article:published_time" content="${esc(post.date)}">
<meta property="og:description" content="${esc(post.summary || config.tagline)}">
<meta property="og:url" content="${esc(shareUrl)}">
${post.summary ? `<meta name="description" content="${esc(post.summary)}">` : ''}
<meta name="twitter:card" content="summary_large_image">`;
    out = out.replace('</head>', `${og}\n</head>`);
  }

  return out;
}
