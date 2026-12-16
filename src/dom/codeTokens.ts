import type { HLJSApi } from 'highlight.js';
import type { CodeToken } from './codeBlockTypes';

export function tokenizeCode(languages: HLJSApi, doc: Document, code: string, language: string): CodeToken[][] | undefined {
  if (!languages.getLanguage(language)) return;
  const template = doc.createElement('template');
  template.innerHTML = languages.highlight(code, { language, ignoreIllegals: true }).value;
  const lines: CodeToken[][] = [[]];
  function collect(node: Node, className: string) {
    if (node.nodeType === 3) {
      const parts = (node.nodeValue ?? '').split(/\r?\n/);
      for (let i = 0; i < parts.length; i++) {
        if (i) lines.push([]);
        if (parts[i]) lines[lines.length - 1].push({ content: parts[i], className });
      }
    } else {
      const scope = (node as Element).className;
      for (const child of node.childNodes) collect(child, scope ? [className, scope].filter(Boolean).join(' ') : className);
    }
  }
  collect(template.content, '');
  return lines;
}

