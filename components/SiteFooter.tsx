import config from '@/site.config';

export default function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <p>
          © {new Date().getFullYear()} {config.author}. Written and built by hand.
        </p>
        <div className="foot-links">
          {config.links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
          <a href="/feed.xml">RSS</a>
        </div>
      </div>
    </footer>
  );
}
