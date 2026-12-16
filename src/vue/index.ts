/** Re-exports code block, code block types, and settings component through a single module for consumers. */

import { createCodeBlock } from '../dom/codeBlock';
import type { CodeBlockSettings } from '../dom/codeBlockTypes';
import { settingsComponent } from './settingsComponent';

export * from './controls';
export const CodeBlock = settingsComponent<CodeBlockSettings>('CodeBlock', createCodeBlock);
