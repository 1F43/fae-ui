/** Checks that theme resources exports ordinary semantic resources using the shared theme. */

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { uiTheme } from '../ThemeResources';

const srcRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('ui package theme contract', () => {
  it('exports ordinary semantic resources using the shared theme', () => {
    for (const value of Object.values(uiTheme)) expect(value).not.toMatch(/#[\da-f]{3,8}\b|\brgba?\(|\d(?:px|ms)\b/i);
    expect(uiTheme.surfacePrimary).toBe('var(--surface-primary)');
    expect(uiTheme.textPrimary).toBe('var(--text-primary)');
    expect(uiTheme.accent).toBe('var(--accent-color)');
  });

  it('does not depend on application or branded resource names', () => {
    const files = ['theme.css', 'styles/CollectionControls.css', 'styles/TemporalPicker.css', 'react/controls/ComboBox.tsx', 'react/controls/NumberInput.tsx',
      'react/overlays/ContextMenu.tsx', 'react/visual/Icons.tsx', 'react/visual/ScrollArea.tsx'];
    const source = files.map((file) => readFileSync(resolve(srcRoot, file), 'utf8')).join('\n');
    const { name } = JSON.parse(readFileSync(resolve(srcRoot, '../package.json'), 'utf8'));
    expect(source).not.toContain('--' + name.slice(1).split('/')[0] + '-');
    expect(source).not.toMatch(/--clr-|--az-|--web-terminal-/);
    expect(source).not.toMatch(/:root\s*\{/);
  });
});
