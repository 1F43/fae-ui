/** Checks that temporal picker focus moves focus into the popover and handles Escape there without closing an enclosing dialog. */

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dialog } from '../../overlays/Dialog';
import { DatePicker } from '../TemporalPicker';

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function (this: Element) {
    return (this.isConnected ? [new DOMRect(0, 0, 10, 10)] : []) as unknown as DOMRectList;
  });
});
afterEach(() => vi.restoreAllMocks());

describe('TemporalPicker focus', () => {
  it('moves focus into the popover and handles Escape there without closing an enclosing dialog', async () => {
    const onDialogClose = vi.fn();
    render(<Dialog title="Filters" onClose={onDialogClose}>
      <DatePicker value="2024-09-15" onChange={vi.fn()} />
    </Dialog>);
    await act(async () => { await Promise.resolve(); });
    const trigger = screen.getByRole('button', { name: 'Choose date' });
    trigger.focus();
    fireEvent.click(trigger);
    const popover = await screen.findByRole('dialog', { name: 'Choose date' });
    expect(popover).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement).toHaveClass('is-selected');

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Choose date' })).not.toBeInTheDocument();
    expect(onDialogClose).not.toHaveBeenCalled();
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('returns focus to the trigger after Done', async () => {
    render(<DatePicker value="2024-09-15" onChange={vi.fn()} />);
    const trigger = screen.getByRole('button', { name: 'Choose date' });
    fireEvent.click(trigger);
    await screen.findByRole('dialog', { name: 'Choose date' });
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
