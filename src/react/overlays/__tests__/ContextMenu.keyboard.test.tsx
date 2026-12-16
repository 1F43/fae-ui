/** Checks context menu keyboard results for first, more, and nested. */

import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ContextMenu } from '../ContextMenu';

function ContextMenuHarness({ onAction }: { onAction: () => void }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" onClick={() => setOpen(true)}>Open menu</button>
    {open ? <ContextMenu
      x={10}
      y={10}
      items={[
        { separator: true },
        { label: 'First', action: onAction },
        { separator: true },
        { separator: true },
        { label: 'More', submenu: [{ separator: true }, { label: 'Nested', action: onAction }, { separator: true }] },
        { label: 'Last', action: onAction },
        { separator: true },
      ]}
      onClose={() => setOpen(false)}
    /> : null}
  </>;
}

describe('ContextMenu keyboard behavior', () => {
  it.each(['ltr', 'rtl'])('navigates submenus and restores trigger focus in %s', async direction => {
    const onAction = vi.fn();
    render(<ContextMenuHarness onAction={onAction} />);
    const trigger = screen.getByRole('button', { name: 'Open menu' });
    trigger.style.direction = direction;
    trigger.focus();
    fireEvent.click(trigger);

    const first = screen.getByRole('menuitem', { name: 'First' });
    await waitFor(() => expect(first).toHaveFocus());
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    const more = screen.getByRole('menuitem', { name: 'More' });
    expect(more).toHaveFocus();

    fireEvent.keyDown(more, { key: direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight' });
    const nested = await screen.findByRole('menuitem', { name: 'Nested' });
    await waitFor(() => expect(nested).toHaveFocus());
    fireEvent.keyDown(nested, { key: direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft' });
    expect(more).toHaveFocus();

    fireEvent.keyDown(more, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
