/** Checks that flyout keeps interactive content open and returns focus on Escape. */

import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Flyout } from '../Flyout';
import { Dialog } from '../Dialog';
import { createFlyout } from '../../../dom/flyout';

describe('Flyout', () => {
  it('keeps interactive content open and returns focus on Escape', () => {
    const outer = vi.fn();
    render(<Dialog layout="custom" aria-label="Preferences" onClose={outer}>
      <Flyout label="Font"><input aria-label="Name" /></Flyout>
    </Dialog>);
    const button = screen.getByRole('button', { name: 'Font' });
    fireEvent.click(button);
    const field = screen.getByRole('textbox');
    field.focus();
    fireEvent.mouseDown(field);
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(outer).not.toHaveBeenCalled();
    expect(button).toHaveFocus();
  });

  it('retains the panel until exit finishes and cancels a stale close on reopen', async () => {
    const panel = (open: boolean) => <Flyout open={open} label="Edit"><input /></Flyout>;
    const view = render(panel(true));
    const node = screen.getByRole('dialog');
    let finish!: () => void;
    const finished = new Promise<void>(resolve => { finish = resolve; });
    Object.defineProperty(node, 'getAnimations', { value: () => [{ animationName: 'ui-popup-collapse', finished }] });
    view.rerender(panel(false));
    expect(node).toHaveAttribute('data-exiting');
    expect(node).toHaveAttribute('aria-hidden', 'true');
    view.rerender(panel(true));
    await act(async () => { finish(); await finished; });
    expect(screen.getByRole('dialog')).toBe(node);
    expect(node).not.toHaveAttribute('data-exiting');
  });

  it('notifies a lazy dialog owner once after its panel is removed', () => {
    const onExited = vi.fn();
    const dialog = (open: boolean) => <Dialog layout="custom" aria-label="Preferences"
      open={open} onClose={vi.fn()} onExited={onExited}>Settings</Dialog>;
    const view = render(dialog(false));
    expect(onExited).not.toHaveBeenCalled();
    view.rerender(dialog(true));
    view.rerender(dialog(false));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onExited).toHaveBeenCalledOnce();
  });

  it('honors outside dismissal and removes DOM and listeners on dispose', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const onOpenChange = vi.fn();
    const settings = { label: 'Edit', content: 'Content', onOpenChange };
    const view = createFlyout(host, { ...settings, closeOnOutside: false });
    try {
      fireEvent.click(screen.getByRole('button'));
      fireEvent.mouseDown(document.body);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      view.update(settings);
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    } finally {
      view.dispose();
      host.remove();
    }
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });
});
