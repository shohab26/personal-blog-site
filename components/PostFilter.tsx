'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import PostCard from './PostCard';
import type { Post } from '@/lib/types';
import config from '@/site.config';

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

export default function PostFilter({
  posts,
  tags,
}: {
  posts: Post[];
  tags: [string, number][];
}) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  // "/" jumps to search, the way every developer tool does it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName ?? '';
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      const matchesTags = active.length === 0 || (p.tags ?? []).some((t) => active.includes(t));
      if (!matchesTags) return false;
      if (!q) return true;
      return `${p.title} ${p.summary ?? ''} ${(p.tags ?? []).join(' ')}`.toLowerCase().includes(q);
    });
  }, [posts, query, active]);

  const toggleTag = (tag: string) =>
    setActive((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  return (
    <>
      <div className="sec-head">
        <h2>All writing</h2>
        <span className="count">
          {shown.length === posts.length ? `${posts.length} total` : `${shown.length} of ${posts.length}`}
        </span>
      </div>

      <div className="controls">
        <label className="search">
          <SearchIcon />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
            placeholder="Search posts…"
            autoComplete="off"
            aria-label="Search posts"
          />
        </label>

        {tags.length > 0 && (
          <div className="tagbar" role="group" aria-label="Filter by tag">
            {tags.map(([tag, n]) => (
              <button
                key={tag}
                type="button"
                className="tag"
                aria-pressed={active.includes(tag)}
                onClick={() => toggleTag(tag)}
                style={{ ['--a' as string]: `var(--${config.tagColors[tag] ?? 'amber'})` }}
              >
                {tag} <span style={{ opacity: 0.5 }}>{n}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {shown.length > 0 ? (
        <div className="grid">
          {shown.map((p) => (
            <PostCard key={p.slug} post={p} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <strong>No posts match that.</strong>
          <br />
          Try a different word or clear the filters.
        </div>
      )}
    </>
  );
}
