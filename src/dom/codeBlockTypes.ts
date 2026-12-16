/** Defines code block types fields for content, color, and font style. */

import type { DialogOptions } from './dialog/settings';
import type { IconName } from './icon';

export interface CodeToken {
  content: string;
  color?: string;
  fontStyle?: number;
  className?: string;
  hint?: string;
}
export type CodeTokens = readonly (readonly CodeToken[])[];
export interface CodeLineMark {
  line: number;
  highlight?: boolean;
  focus?: boolean;
  diff?: 'add' | 'remove';
  words?: readonly string[];
  prompt?: string;
}
export interface CodeSnippet {
  code: string;
  language?: string;
  copyText?: string;
  tokens?: CodeTokens;
  marks?: readonly CodeLineMark[];
}
export interface CodeFile extends CodeSnippet {
  name: string;
  groupValue?: string;
}
export interface CodeFileGroup {
  value: string;
  label: string;
  files: readonly CodeFile[];
  defaultFile?: string;
}
export interface CodeBlockSettings extends Partial<CodeSnippet>, Pick<DialogOptions, 'localeScope' | 'messages' | 't'> {
  title?: string;
  icon?: IconName;
  frame?: 'code' | 'terminal';
  files?: readonly CodeFile[];
  defaultFile?: string;
  activeFile?: string;
  onFileChange?(name: string): void;
  fileSelector?: 'menu' | 'tabs';
  fileGroups?: readonly CodeFileGroup[];
  groupLabel?: string;
  defaultGroup?: string;
  activeGroup?: string;
  onGroupChange?(value: string): void;
  syncKey?: string;
  copy?: boolean;
  lineNumbers?: boolean | number;
  wrap?: boolean;
  maxHeight?: number | string;
  collapseAfter?: number;
  expanded?: boolean;
  onExpandedChange?(expanded: boolean): void;
  highlight?: false | ((code: string, language: string, signal: AbortSignal) => CodeTokens | Promise<CodeTokens>);
  onHighlightError?(error: unknown): void;
  preview?: false | ((host: HTMLElement) => void | (() => void));
  previewPlacement?: 'tabs' | 'top' | 'bottom' | 'start' | 'end';
  defaultView?: 'code' | 'preview';
  view?: 'code' | 'preview';
  onViewChange?(view: 'code' | 'preview'): void;
  className?: string;
}

