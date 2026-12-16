/** Checks that confirmation dialog focuses confirm, traps Tab, closes only itself on Escape, and returns focus. */

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfirmationDialog } from '../ConfirmationDialog';
import { Dialog } from '../Dialog';
import { TextInputDialog } from '../TextInputDialog';

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function (this: Element) {
    return (this.isConnected ? [new DOMRect(0, 0, 10, 10)] : []) as unknown as DOMRectList;
  });
});
afterEach(() => vi.restoreAllMocks());

const flush = () => act(async () => { await Promise.resolve(); });

function ConfirmOverDialog({ onDialogClose, onCancel, onConfirm }: { onDialogClose: () => void; onCancel: () => void; onConfirm: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return <Dialog title="Settings" onClose={onDialogClose}>
    <button type="button" onClick={() => setConfirming(true)}>Delete</button>
    {confirming && <ConfirmationDialog title="Delete item" message="This cannot be undone." onConfirm={onConfirm}
      onCancel={() => { onCancel(); setConfirming(false); }} />}
  </Dialog>;
}

describe('ConfirmationDialog focus', () => {
  it('focuses confirm, traps Tab, closes only itself on Escape, and returns focus', async () => {
    const onDialogClose = vi.fn();
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(<ConfirmOverDialog onDialogClose={onDialogClose} onCancel={onCancel} onConfirm={onConfirm} />);
    await flush();
    const opener = screen.getByRole('button', { name: 'Delete' });
    opener.focus();
    fireEvent.click(opener);
    await flush();
    const dialog = screen.getByRole('dialog', { name: 'Delete item' });
    expect(dialog).toHaveAccessibleDescription('This cannot be undone.');
    const confirm = screen.getByRole('button', { name: 'Confirm' });
    expect(confirm).toHaveFocus();
    expect(confirm).toHaveAttribute('type', 'button');
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(confirm).toHaveFocus();

    fireEvent.keyDown(confirm, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onDialogClose).not.toHaveBeenCalled();
    await flush();
    expect(screen.queryByRole('dialog', { name: 'Delete item' })).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('confirms on Enter without letting the key reach document listeners', async () => {
    const onConfirm = vi.fn();
    const documentListener = vi.fn();
    document.addEventListener('keydown', documentListener);
    render(<ConfirmationDialog title="Apply" message="Apply changes?" onConfirm={onConfirm} onCancel={vi.fn()} />);
    await flush();
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Apply' }), { key: 'Enter' });
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(documentListener).not.toHaveBeenCalled();
    document.removeEventListener('keydown', documentListener);
  });
});

describe('TextInputDialog focus', () => {
  it('focuses the input, submits on Enter, and cancels on Escape without closing the parent dialog', async () => {
    const onDialogClose = vi.fn();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<Dialog title="Layouts" onClose={onDialogClose}>
      <TextInputDialog title="Rename layout" message="Enter a new name." defaultValue="Main" onConfirm={onConfirm} onCancel={onCancel} />
    </Dialog>);
    await flush();
    const input = screen.getByRole('textbox');
    expect(screen.getByRole('dialog', { name: 'Rename layout' })).toBeInTheDocument();
    expect(input).toHaveFocus();
    for (const button of screen.getAllByRole('button')) expect(button).toHaveAttribute('type', 'button');

    fireEvent.keyDown(input, { key: 'Tab', shiftKey: true });
    expect(screen.getByRole('button', { name: 'OK' })).toHaveFocus();

    fireEvent.change(input, { target: { value: '  Renamed  ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onConfirm).toHaveBeenCalledWith('Renamed');

    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onConfirm).toHaveBeenCalledOnce();

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onDialogClose).not.toHaveBeenCalled();
  });

  it('restores focus to the opener when closed', async () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const view = render(<TextInputDialog title="Name" message="Name it." onConfirm={vi.fn()} onCancel={vi.fn()} />);
    await flush();
    expect(screen.getByRole('textbox')).toHaveFocus();
    view.unmount();
    await waitFor(() => expect(opener).toHaveFocus());
    opener.remove();
  });
});
