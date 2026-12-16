/** Parses inline notation and Twoslash output for annotated code blocks. */

import type { CodeLineMark, CodeSnippet, CodeToken, CodeTokens } from './codeBlockTypes';

export function parseCodeNotation(input: string): CodeSnippet {
  const lines: string[] = [], marks: CodeLineMark[] = [];
  const words: string[] = [];
  const marker = /(?:\/\/|#|\/\*|<!--)\s*\[!code (highlight|focus|\+\+|--|word:[^\]]+)\]\s*(?:\*\/|-->)?\s*$/;
  for (const line of input.split(/\r?\n/)) {
    const match = marker.exec(line);
    if (!match) { lines.push(line); continue; }
    const source = line.slice(0, match.index).trimEnd();
    const directive = match[1];
    if (directive.startsWith('word:') && !source.trim()) {
      words.push(directive.slice(5));
      continue;
    }
    lines.push(source);
    const mark: CodeLineMark = { line: lines.length };
    if (directive === 'focus') mark.focus = true;
    else if (directive === 'highlight') mark.highlight = true;
    else if (directive === '++' || directive === '--') mark.diff = directive === '++' ? 'add' : 'remove';
    else mark.words = [directive.slice(5)];
    marks.push(mark);
  }
  if (words.length) lines.forEach((line, i) => {
    const matches = words.filter(word => line.includes(word));
    if (!matches.length) return;
    const mark = marks.find(item => item.line === i + 1);
    if (mark) mark.words = [...(mark.words ?? []), ...matches];
    else marks.push({ line: i + 1, words: matches });
  });
  return { code: lines.join(input.includes('\r\n') ? '\r\n' : '\n'), marks };
}

interface TypeInfo {
  type: string;
  line: number;
  character: number;
  length: number;
  text?: string;
  docs?: string;
}

export function fromTwoslash(result: { code: string; nodes: readonly TypeInfo[] }, syntax?: CodeTokens): CodeSnippet {
  const hints = new Map<number, TypeInfo[]>();
  for (const node of result.nodes) {
    if (!node.text || node.length <= 0 || !['hover', 'query', 'error'].includes(node.type)) continue;
    const list = hints.get(node.line) ?? [];
    list.push(node);
    hints.set(node.line, list);
  }
  const tokens = result.code.split(/\r?\n/).map((line, index) => {
    const parts = syntax?.[index] ?? [{ content: line }];
    const entries = hints.get(index);
    if (!entries?.length) return parts;
    entries.sort((a, b) => a.character - b.character);
    const output: CodeToken[] = [];
    let offset = 0, hintIndex = 0;
    for (const token of parts) {
      const end = offset + token.content.length;
      let pos = offset;
      while (pos < end) {
        while (hintIndex < entries.length && entries[hintIndex].character + entries[hintIndex].length <= pos) hintIndex++;
        const next = entries[hintIndex];
        const inside = next && pos >= next.character;
        const until = Math.min(end, next ? next.character + (inside ? next.length : 0) : end);
        output.push({ ...token, content: token.content.slice(pos - offset, until - offset),
          hint: inside ? [next.text, next.docs].filter(Boolean).join('\n\n') : token.hint });
        pos = until;
      }
      offset = end;
    }
    return output;
  });
  return { code: result.code, tokens };
}

