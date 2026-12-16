/** Checks that dialog uses showcase close chrome for a regular dialog. */

import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from '../Dialog';

describe('Dialog variants', () => {
  it('uses showcase close chrome for a regular dialog', () => {
    render(<Dialog title="Details" onClose={vi.fn()}><p>Content</p></Dialog>);

    expect(screen.getByRole('dialog', { name: 'Details' })).toHaveClass('app-dialog-panel--default');
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Details' }).querySelector('.app-dialog-content')).toBeInTheDocument();
  });

  it('uses footer actions without a close button for cancel and confirm dialogs', () => {
    render(<Dialog title="Confirm change" onClose={vi.fn()}><form><div className="app-dialog-actions"><button>Cancel</button><button>Confirm</button></div></form></Dialog>);

    expect(screen.getByRole('dialog', { name: 'Confirm change' })).toHaveClass('app-dialog-panel--confirmation');
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/Dialog.css'), 'utf8');
    expect(styles).toMatch(/\.app-dialog-actions\s*\{[^}]*display:\s*flex[^}]*justify-content:\s*flex-end[^}]*gap:\s*var\(--panel-padding\)/s);
  });
});
