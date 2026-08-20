'use client';

import { useCallback, useRef } from 'react';

import { Icon } from './icons';

export type EditorMode = 'edit' | 'split' | 'prev';

interface EditorProps {
  value: string;
  onChange: (next: string) => void;
  mode: EditorMode;
  onModeChange: (mode: EditorMode) => void;
  onImage: (file: File) => void;
  previewHtml: string;
  previewPending: boolean;
}

export default function Editor({
  value, onChange, mode, onModeChange, onImage, previewHtml, previewPending,
}: EditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  /** Wrap the selection, or drop in a placeholder when nothing is selected. */
  const surround = useCallback(
    (before: string, after: string, placeholder = '') => {
      const ta = ref.current;
      if (!ta) return;
      const { selectionStart: s, selectionEnd: e } = ta;
      const sel = value.slice(s, e) || placeholder;
      onChange(value.slice(0, s) + before + sel + after + value.slice(e));
      requestAnimationFrame(() => {
        ta.focus();
        ta.selectionStart = s + before.length;
        ta.selectionEnd = s + before.length + sel.length;
      });
    },
    [value, onChange]
  );

  /** Prefix every line the selection touches, replacing any existing marker. */
  const prefixLines = useCallback(
    (prefix: string | ((n: number) => string)) => {
      const ta = ref.current;
      if (!ta) return;
      const { selectionStart: s, selectionEnd: e } = ta;
      const start = value.lastIndexOf('\n', s - 1) + 1;
      let end = value.indexOf('\n', e);
      if (end === -1) end = value.length;

      const block = value.slice(start, end) || 'Item';
      let n = 0;
      const out = block
        .split('\n')
        .map((line) => {
          n += 1;
          const p = typeof prefix === 'function' ? prefix(n) : prefix;
          return p + line.replace(/^([#>\-*]+\s*|\d+\.\s*)/, '');
        })
        .join('\n');

      onChange(value.slice(0, start) + out + value.slice(end));
      requestAnimationFrame(() => {
        ta.focus();
        ta.selectionStart = start;
        ta.selectionEnd = start + out.length;
      });
    },
    [value, onChange]
  );

  const insertLink = () => {
    const url = window.prompt('Link URL:', 'https://');
    if (url) surround('[', `](${url})`, 'link text');
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === 'b') { e.preventDefault(); surround('**', '**', 'bold text'); }
    else if (k === 'i') { e.preventDefault(); surround('*', '*', 'italic text'); }
    else if (k === 'k') { e.preventDefault(); insertLink(); }
  };

  const takeFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).filter((f) => f.type.startsWith('image/')).forEach(onImage);
  };

  return (
    <>
      <div className="toolbar">
        <button type="button" onClick={() => prefixLines('## ')} title="Heading">H2</button>
        <button type="button" onClick={() => prefixLines('### ')} title="Subheading">H3</button>
        <span className="div" />
        <button type="button" onClick={() => surround('**', '**', 'bold text')} title="Bold (Ctrl+B)">{Icon.bold}</button>
        <button type="button" onClick={() => surround('*', '*', 'italic text')} title="Italic (Ctrl+I)">{Icon.italic}</button>
        <span className="div" />
        <button type="button" onClick={() => prefixLines('- ')} title="Bullet list">{Icon.ul}</button>
        <button type="button" onClick={() => prefixLines((n) => `${n}. `)} title="Numbered list">{Icon.ol}</button>
        <button type="button" onClick={() => prefixLines('> ')} title="Quote">{Icon.quote}</button>
        <span className="div" />
        <button type="button" onClick={() => surround('\n```\n', '\n```\n', 'code here')} title="Code block">{Icon.code}</button>
        <button type="button" onClick={insertLink} title="Link (Ctrl+K)">{Icon.link}</button>
        <button type="button" onClick={() => fileRef.current?.click()} title="Insert image">{Icon.image}</button>
        <button type="button" onClick={() => surround('\n\n---\n\n', '')} title="Divider">—</button>
        <span className="grow" />
        <div className="modes" role="tablist">
          {(['edit', 'split', 'prev'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => onModeChange(m)}
            >
              {m === 'prev' ? 'Preview' : m}
            </button>
          ))}
        </div>
      </div>

      <div className={`editor-wrap${mode === 'split' ? ' split' : ''}`}>
        {mode !== 'prev' && (
          <textarea
            ref={ref}
            className="body-input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            onPaste={(e) => {
              const imgs = Array.from(e.clipboardData.items).filter((i) => i.type.startsWith('image/'));
              if (imgs.length) {
                e.preventDefault();
                imgs.forEach((i) => { const f = i.getAsFile(); if (f) onImage(f); });
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); takeFiles(e.dataTransfer.files); }}
            placeholder={
              'Write your post here.\n\n' +
              'Markdown works — **bold**, *italic*, `code`, [links](https://example.com), and lists.\n' +
              'Drag or paste an image straight into this box to upload it.'
            }
          />
        )}

        {mode !== 'edit' && (
          <div className="preview-pane">
            <iframe title="Preview" srcDoc={previewHtml} sandbox="allow-same-origin" />
            {previewPending && <div className="loading">rendering…</div>}
          </div>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => { takeFiles(e.target.files); e.target.value = ''; }}
      />
    </>
  );
}
