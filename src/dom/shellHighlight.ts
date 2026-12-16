import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import { tokenizeCode } from './codeTokens';

const shell = hljs.newInstance();
shell.registerLanguage('bash', bash);

export function highlightCode(doc: Document, code: string, language: string) {
  return tokenizeCode(shell, doc, code, language);
}
