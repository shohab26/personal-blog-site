import type { Metadata } from 'next';

import config from '@/site.config';

export const metadata: Metadata = {
  title: 'About',
  description: `About ${config.author}.`,
};

export default function AboutPage() {
  return (
    <section className="prose wrap">
      <div className="eyebrow">About</div>
      <h1>{config.author}</h1>
      <p>{config.intro}</p>

      <h2>What you&apos;ll find here</h2>
      <p>
        Each post is a single self-contained page — architecture walkthroughs, security models,
        and write-ups of problems I&apos;ve worked through. They&apos;re built to be read once,
        top to bottom, without hunting through a wiki.
      </p>

      <h2>Get in touch</h2>
      <p>
        {config.links.map((l, i) => (
          <span key={l.href}>
            {i > 0 ? ' · ' : ''}
            <a href={l.href}>{l.label}</a>
          </span>
        ))}
      </p>
    </section>
  );
}
