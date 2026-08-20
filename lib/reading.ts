/**
 * Reading estimates. Kept free of Node imports so the Studio's client
 * components can show a live word count without pulling in `fs`.
 */

/**
 * Non-Latin scripts read slower than the ~220 wpm English average, and these
 * posts mix Bengali with English, so scale by how much of the text is Bengali.
 */
export function readingSpeed(text: string): number {
  const bengali = (text.match(/[ঀ-৿]/g) ?? []).length;
  const ratio = text.length ? bengali / text.length : 0;
  return Math.round(220 - ratio * 70);
}

export interface ReadingEstimate {
  words: number;
  readingMinutes: number;
}

export function estimate(text: string): ReadingEstimate {
  const words = text ? text.split(/\s+/).length : 0;
  return { words, readingMinutes: Math.max(1, Math.round(words / readingSpeed(text))) };
}

/** Strip Markdown syntax down to prose, then estimate. */
export function inspectMarkdown(md: string): ReadingEstimate {
  const text = String(md ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return estimate(text);
}
