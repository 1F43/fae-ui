/** Connects code block types and tooltip for code lines. */

import type { CodeLineMark, CodeSnippet, CodeToken, CodeTokens } from './codeBlockTypes';
import { attachTooltip } from './tooltip';

function emphasis(text: string, words: readonly string[] = []) {
  const ranges: [number, number][] = [];
  for (const word of words) {
    if (!word) continue;
    for (let index = text.indexOf(word); index >= 0; index = text.indexOf(word, index + word.length)) {
      ranges.push([index, index + word.length]);
    }
  }
  return ranges.sort((a, b) => a[0] - b[0]);
}

function paintToken(doc: Document, token: CodeToken, cleanups: (() => void)[]) {
  if (!token.className && !token.color && !token.fontStyle && !token.hint) return doc.createTextNode(token.content);
  const span = doc.createElement('span');
  span.textContent = token.content;
  if (token.className) span.className = token.className;
  if (token.color) span.style.color = token.color;
  if (token.fontStyle && token.fontStyle > 0) {
    if (token.fontStyle & 1) span.style.fontStyle = 'italic';
    if (token.fontStyle & 2) span.style.fontWeight = 'bold';
    span.style.textDecorationLine = [token.fontStyle & 4 && 'underline', token.fontStyle & 8 && 'line-through'].filter(Boolean).join(' ');
  }
  if (token.hint) {
    span.tabIndex = 0;
    span.classList.add('ui-code-block__hint');
    span.setAttribute('aria-label', token.content + ', ' + token.hint);
    cleanups.push(attachTooltip(span, () => token.hint).dispose);
  }
  return span;
}

export function renderCodeLines(code: HTMLElement, source: CodeSnippet, tokens: CodeTokens | undefined,
  numbers: boolean | number | undefined, limit: number | undefined, t: (key: string) => string) {
  const doc = code.ownerDocument;
  const plain = !tokens && !source.marks?.length && (numbers === false || numbers === undefined) && !limit;
  code.toggleAttribute('data-plain', plain);
  if (plain) {
    code.textContent = source.code;
    return;
  }
  const rows = source.code.split(/\r?\n/);
  const visible = limit ? Math.min(limit, rows.length) : rows.length;
  const marks = new Map<number, CodeLineMark>();
  for (const mark of source.marks ?? []) marks.set(mark.line, { ...marks.get(mark.line), ...mark });
  const focused = [...marks.values()].some(mark => mark.focus);
  const cleanups: (() => void)[] = [];
  const fragment = doc.createDocumentFragment();
  const start = typeof numbers === 'number' ? numbers : 1;
  code.style.setProperty('--_digits', String(Math.max(String(start).length, String(start + visible - 1).length)));
  code.toggleAttribute('data-numbered', numbers !== undefined && numbers !== false);
  for (let i = 0; i < visible; i++) {
    const row = doc.createElement('span');
    row.className = 'ui-code-block__line';
    const mark = marks.get(i + 1);
    row.toggleAttribute('data-highlight', !!mark?.highlight);
    row.toggleAttribute('data-dim', focused && !mark?.focus);
    if (mark?.diff) row.dataset.diff = mark.diff;
    const gutter = doc.createElement('span');
    gutter.className = 'ui-code-block__gutter';
    gutter.dataset.number = String(start + i);
    gutter.setAttribute('aria-hidden', 'true');
    const body = doc.createElement('span');
    body.className = 'ui-code-block__text';
    if (mark?.diff || mark?.prompt) {
      body.dataset.prefix = mark.prompt ?? (mark.diff === 'add' ? '+' : '−');
      if (mark.diff) {
        const label = doc.createElement('span');
        label.className = 'ui-code-block__sr';
        label.textContent = t(mark.diff === 'add' ? 'Added line' : 'Removed line') + ' ';
        body.append(label);
      }
    }
    const line = rows[i], ranges = emphasis(line, mark?.words);
    const highlighted = tokens?.[i];
    const parts = highlighted && highlighted.map(token => token.content).join('') === line ? highlighted : [{ content: line }];
    let offset = 0, range = 0;
    for (const token of parts) {
      const end = offset + token.content.length;
      let pos = offset;
      while (pos < end) {
        while (range < ranges.length && ranges[range][1] <= pos) range++;
        const current = ranges[range];
        const marked = current && current[0] <= pos;
        const until = Math.min(end, current ? current[marked ? 1 : 0] : end);
        const piece = pos === offset && until === end ? token : { ...token, content: token.content.slice(pos - offset, until - offset) };
        const content = paintToken(doc, piece, cleanups);
        if (marked) {
          const word = doc.createElement('mark');
          word.append(content);
          body.append(word);
        } else body.append(content);
        pos = until;
      }
      offset = end;
    }
    row.append(gutter, body);
    fragment.append(row);
    if (i + 1 < visible) fragment.append('\n');
  }
  code.replaceChildren(fragment);
  return () => { for (const dispose of cleanups) dispose(); };
}

