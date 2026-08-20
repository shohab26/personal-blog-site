'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';

import Editor, { type EditorMode } from './Editor';
import { Icon } from './icons';
import Library from './Library';
import { ToastProvider, useToast } from './Toasts';
import UploadDrop from './UploadDrop';
import {
  deletePost, getSource, inspectUpload, publishPost, renderPreview, updatePost, uploadImage,
} from '@/app/studio/actions';
import { inspectMarkdown } from '@/lib/reading';
import type { Post, PostKind } from '@/lib/types';

type View = 'compose' | 'library';

const todayISO = () => new Date().toISOString().slice(0, 10);

function StudioInner({ initialPosts, initialTags }: { initialPosts: Post[]; initialTags: string[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const [posts, setPosts] = useState(initialPosts);
  const [tags, setTags] = useState(initialTags);
  const [view, setView] = useState<View>('compose');
  const [kind, setKind] = useState<PostKind>('markdown');
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // form state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [summary, setSummary] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [date, setDate] = useState(todayISO());
  const [slug, setSlug] = useState('');
  const [draft, setDraft] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [hint, setHint] = useState('');

  // preview
  const [mode, setMode] = useState<EditorMode>('edit');
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewPending, setPreviewPending] = useState(false);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setPosts(initialPosts), [initialPosts]);
  useEffect(() => setTags(initialTags), [initialTags]);

  const counts = useMemo(() => inspectMarkdown(body), [body]);

  /* ---------------- preview ---------------- */
  useEffect(() => {
    if (mode === 'edit' || kind !== 'markdown') return;
    setPreviewPending(true);
    if (previewTimer.current) clearTimeout(previewTimer.current);
    previewTimer.current = setTimeout(() => {
      renderPreview({ body, title, summary, tags: tagInput, date })
        .then((html) => setPreviewHtml(html))
        .catch(() => toast({ title: 'Preview failed', bad: true }))
        .finally(() => setPreviewPending(false));
    }, 340);
    return () => { if (previewTimer.current) clearTimeout(previewTimer.current); };
  }, [mode, kind, body, title, summary, tagInput, date, toast]);

  /* ---------------- form ---------------- */
  const reset = useCallback(() => {
    setEditing(null); setKind('markdown');
    setTitle(''); setBody(''); setSummary(''); setTagInput('');
    setDate(todayISO()); setSlug(''); setDraft(false); setPinned(false);
    setFile(null); setHint(''); setMode('edit'); setPreviewHtml('');
  }, []);

  const beginEdit = useCallback(async (post: Post) => {
    setEditing(post.slug);
    setKind(post.kind);
    setTitle(post.title);
    setSummary(post.summary ?? '');
    setTagInput((post.tags ?? []).join(', '));
    setDate(post.date);
    setSlug(post.slug);
    setDraft(!!post.draft);
    setPinned(!!post.pinned);
    setFile(null);
    setView('compose');
    setMode('edit');

    if (post.kind === 'markdown') {
      setHint('loading…');
      const res = await getSource(post.slug);
      if (res.error) { toast({ title: 'Could not load the post', message: res.error, bad: true }); setHint(''); }
      else { setBody(res.source ?? ''); setHint('written post'); }
    } else {
      setBody('');
      setHint('file optional — replaces the original');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [toast]);

  const takeUpload = useCallback(async (f: File) => {
    if (!/\.html?$/i.test(f.name)) {
      toast({ title: 'Wrong file type', message: 'Only .html files can be published.', bad: true });
      return;
    }
    setFile(f);
    const fd = new FormData();
    fd.append('file', f);
    const info = await inspectUpload(fd);
    if (info.error) return;
    setTitle((t) => t || info.title || '');
    setSummary((s) => s || info.summary || '');
    if (!editing) setSlug((s) => s || info.slug || '');
    setHint(`${info.readingMinutes} min · ${info.words?.toLocaleString()} words`);
  }, [editing, toast]);

  const addImage = useCallback(async (f: File) => {
    const marker = `\n![uploading ${f.name}…]()\n`;
    setBody((b) => b + marker);
    const fd = new FormData();
    fd.append('image', f);
    const res = await uploadImage(fd);
    if (res.error) {
      setBody((b) => b.replace(marker, ''));
      toast({ title: 'Upload failed', message: res.error, bad: true });
      return;
    }
    setBody((b) => b.replace(marker, `\n![${f.name.replace(/\.[^.]+$/, '')}](${res.url})\n`));
    toast({ title: 'Image added', message: res.name });
  }, [toast]);

  const refresh = useCallback(() => startTransition(() => router.refresh()), [router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const writing = kind === 'markdown';

    if (writing && !body.trim()) { toast({ title: 'Nothing to publish', message: 'Write something first.', bad: true }); return; }
    if (writing && !title.trim()) { toast({ title: 'No title', message: 'Give the post a title.', bad: true }); return; }
    if (!writing && !editing && !file) { toast({ title: 'No file', message: 'Choose the HTML file you want to publish.', bad: true }); return; }

    const fd = new FormData();
    fd.append('kind', kind);
    fd.append('title', title);
    fd.append('summary', summary);
    fd.append('tags', tagInput);
    fd.append('date', date);
    fd.append('slug', slug);
    fd.append('draft', String(draft));
    fd.append('pinned', String(pinned));
    if (writing) fd.append('body', body);
    if (file) fd.append('file', file);
    if (editing) fd.append('currentSlug', editing);

    setSaving(true);
    const res = editing ? await updatePost(fd) : await publishPost(fd);
    setSaving(false);

    if (!res.ok) { toast({ title: 'Could not save', message: res.error, bad: true }); return; }
    toast({ title: editing ? 'Saved' : 'Published', message: res.post?.title });
    reset();
    refresh();
    setView('library');
  };

  const remove = async (post: Post) => {
    if (!window.confirm(`Delete "${post.title}"?\n\nThe source file and its entry are removed. This cannot be undone.`)) return;
    const res = await deletePost(post.slug);
    if (!res.ok) { toast({ title: 'Delete failed', message: res.error, bad: true }); return; }
    toast({ title: 'Deleted', message: post.title });
    if (editing === post.slug) reset();
    refresh();
  };

  const addTag = (t: string) => {
    const cur = tagInput.split(',').map((x) => x.trim()).filter(Boolean);
    if (!cur.includes(t)) setTagInput([...cur, t].join(', '));
  };

  return (
    <>
      <header className="top">
        <div className="logo">
          <span className="g">S</span>
          <span>
            Studio <small>portal</small>
          </span>
        </div>
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={view === 'compose'} onClick={() => setView('compose')}>Compose</button>
          <button type="button" role="tab" aria-selected={view === 'library'} onClick={() => setView('library')}>Library</button>
        </div>
        <div className="spacer" />
        <a className="btn ghost" href="/" target="_blank" rel="noopener">{Icon.external} View site</a>
        {pending && <span className="hint">refreshing…</span>}
      </header>

      <div className="shell">
        {view === 'compose' ? (
          <>
            <div className="tabs" role="tablist">
              <button
                type="button" role="tab" aria-selected={kind === 'markdown'}
                disabled={!!editing && kind !== 'markdown'}
                onClick={() => !editing && setKind('markdown')}
              >
                {Icon.write} Write a post
              </button>
              <button
                type="button" role="tab" aria-selected={kind === 'html'}
                disabled={!!editing && kind !== 'html'}
                onClick={() => !editing && setKind('html')}
              >
                {Icon.upload} Upload HTML
              </button>
            </div>

            <form className="compose" onSubmit={submit}>
              <div className="panel">
                {kind === 'markdown' ? (
                  <>
                    <input
                      className="title-input" type="text" value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Post title" autoComplete="off"
                    />
                    <Editor
                      value={body} onChange={setBody}
                      mode={mode} onModeChange={setMode}
                      onImage={addImage}
                      previewHtml={previewHtml} previewPending={previewPending}
                    />
                    <div className="wcount">
                      <span>{counts.words.toLocaleString()} word{counts.words === 1 ? '' : 's'}</span>
                      <span>{counts.readingMinutes} min read</span>
                    </div>
                  </>
                ) : (
                  <>
                    <UploadDrop file={file} onFile={takeUpload} replacing={!!editing} />
                    <div className="field">
                      <label htmlFor="title-upload">Title</label>
                      <input
                        id="title-upload" type="text" value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Read from the file, edit if you like"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h2>{editing ? 'Edit post' : 'New post'}</h2>
                  <span className="hint">{hint}</span>
                </div>

                <div className="field">
                  <label htmlFor="summary">Summary</label>
                  <textarea
                    id="summary" value={summary} onChange={(e) => setSummary(e.target.value)}
                    placeholder="One or two sentences for the homepage card."
                  />
                </div>

                <div className="field">
                  <label htmlFor="tags">Tags</label>
                  <input
                    id="tags" type="text" value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="security, architecture"
                  />
                  <div className="suggest">
                    {tags.slice(0, 8).map((t) => (
                      <button type="button" key={t} onClick={() => addTag(t)}>{t}</button>
                    ))}
                  </div>
                </div>

                <div className="row">
                  <div className="field">
                    <label htmlFor="date">Date</label>
                    <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
                  </div>
                  <div className="field">
                    <label htmlFor="slug">Slug</label>
                    <input id="slug" type="text" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto" />
                  </div>
                </div>

                <label className="check">
                  <input type="checkbox" checked={draft} onChange={(e) => setDraft(e.target.checked)} />
                  <span>Draft <em>— hidden from the site</em></span>
                </label>
                <label className="check">
                  <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
                  <span>Pin to top <em>— leads the homepage</em></span>
                </label>

                <div className="actions">
                  <button className="btn primary" type="submit" disabled={saving}>
                    {saving ? 'Saving…' : editing ? 'Save changes' : 'Publish'}
                  </button>
                  {editing && (
                    <button className="btn ghost" type="button" onClick={reset}>Cancel</button>
                  )}
                </div>
              </div>
            </form>
          </>
        ) : (
          <Library posts={posts} onEdit={beginEdit} onDelete={remove} />
        )}
      </div>
    </>
  );
}

export default function Studio(props: { initialPosts: Post[]; initialTags: string[] }) {
  return (
    <ToastProvider>
      <StudioInner {...props} />
    </ToastProvider>
  );
}
