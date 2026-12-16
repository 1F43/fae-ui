/** Provides highlight code for code highlight. */

import hljs from 'highlight.js/lib/core';
import typescript from 'highlight.js/lib/languages/typescript';
import javascript from 'highlight.js/lib/languages/javascript';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import python from 'highlight.js/lib/languages/python';
import { tokenizeCode } from './codeTokens';

const languages = hljs.newInstance();
for (const [name, grammar] of Object.entries({ typescript, javascript, xml, css, bash, json, markdown, python })) {
  languages.registerLanguage(name, grammar);
}
languages.registerAliases(['tsx'], { languageName: 'typescript' });
languages.registerAliases(['jsx'], { languageName: 'javascript' });
languages.registerAliases(['vue', 'svg'], { languageName: 'xml' });

export function highlightCode(doc: Document, code: string, language: string) {
  return tokenizeCode(languages, doc, code, language);
}
