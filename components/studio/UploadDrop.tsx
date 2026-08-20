'use client';

import { useRef, useState } from 'react';

import { Icon } from './icons';

interface UploadDropProps {
  file: File | null;
  onFile: (file: File) => void;
  /** Editing an existing upload — the file becomes optional. */
  replacing?: boolean;
}

export default function UploadDrop({ file, onFile, replacing = false }: UploadDropProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const take = (files: FileList | null) => {
    const f = files?.[0];
    if (f) onFile(f);
  };

  return (
    <>
      <div
        className={`drop${over ? ' over' : ''}${file ? ' filled' : ''}`}
        tabIndex={0}
        role="button"
        aria-label="Choose an HTML file"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragEnter={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
      >
        {file ? (
          <div className="file">
            <div className="fi">HTML</div>
            <div className="fn">
              <b>{file.name}</b>
              <em>{Math.round(file.size / 1024)} KB · click to replace</em>
            </div>
          </div>
        ) : (
          <>
            <div className="icon">{Icon.upload}</div>
            <strong>{replacing ? 'Replace the HTML file' : 'Drop your HTML file here'}</strong>
            <span>
              {replacing
                ? 'optional — leave empty to keep the current one'
                : 'or click to browse · max 8 MB'}
            </span>
          </>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".html,.htm,text/html"
        hidden
        onChange={(e) => { take(e.target.files); e.target.value = ''; }}
      />
    </>
  );
}
