'use client';

import { useMemo, useState } from 'react';

import { Icon } from './icons';
import { accentFor } from '@/lib/format';
import type { Post } from '@/lib/types';
import config from '@/site.config';

type Filter = 'all' | 'published' | 'draft';

export default function Library({
  posts,
  onEdit,
  onDelete,
}: {
  posts: Post[];
  onEdit: (post: Post) => void;
  onDelete: (post: Post) => void;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (filter === 'draft' && !p.draft) return false;
      if (filter === 'published' && p.draft) return false;
      if (!q) return true;
      return `${p.title} ${p.summary ?? ''} ${(p.tags ?? []).join(' ')}`.toLowerCase().includes(q);
    });
  }, [posts, query, filter]);

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Library</h2>
        <span className="hint">
          {items.length === posts.length
            ? `${posts.length} post${posts.length === 1 ? '' : 's'}`
            : `${items.length} of ${posts.length}`}
        </span>
      </div>

      <div className="lib-tools">
        <label className="lib-search">
          {Icon.view}
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search posts…"
            autoComplete="off"
          />
        </label>
        <div className="filters" role="tablist">
          {(['all', 'published', 'draft'] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
            >
              {f === 'draft' ? 'Drafts' : f === 'all' ? 'All' : 'Published'}
            </button>
          ))}
        </div>
      </div>

      <div className="list">
        {items.length === 0 ? (
          <div className="blank">
            <strong>{posts.length ? 'Nothing matches' : 'No posts yet'}</strong>
            {posts.length
              ? 'Try a different word or filter.'
              : 'Head to Compose to write or upload your first one.'}
          </div>
        ) : (
          items.map((p) => (
            <div
              className="item"
              key={p.slug}
              style={{ ['--a' as string]: `var(--${accentFor(p, config)})` }}
            >
              <span className="bar" />
              <div className="main">
                <div className="t">{p.title}</div>
                <div className="m">
                  {p.pinned && <span className="badge pin">pinned</span>}
                  {p.draft && <span className="badge draft">draft</span>}
                  <span className="badge kind">{p.kind === 'markdown' ? 'written' : 'html'}</span>
                  <span>
                    {p.date} · {p.readingMinutes || 1} min
                  </span>
                  {(p.tags ?? []).map((t) => (
                    <span className="tag" key={t}>#{t}</span>
                  ))}
                </div>
              </div>
              <div className="ops">
                <a className="iop" href={`/p/${p.slug}`} target="_blank" rel="noopener" title="Preview">
                  {Icon.view}
                </a>
                <button className="iop" type="button" onClick={() => onEdit(p)} title="Edit">
                  {Icon.edit}
                </button>
                <button className="iop del" type="button" onClick={() => onDelete(p)} title="Delete">
                  {Icon.trash}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
