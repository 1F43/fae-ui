/** Re-exports code block, code block types, and define control through a single module for consumers. */

import { createCodeBlock } from '../dom/codeBlock';
import type { CodeBlockSettings } from '../dom/codeBlockTypes';
import { defineControl } from './defineControl';

export * from './controls';
export interface CodeBlockElement extends HTMLElement {
  settings?: CodeBlockSettings;
}
export function defineCodeBlock(name = 'ui-code-block', doc?: Document) {
  defineControl<CodeBlockSettings>(name, createCodeBlock, doc);
}
