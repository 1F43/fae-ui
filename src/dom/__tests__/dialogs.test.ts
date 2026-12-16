/** Checks that dialogs returns the same unfinished prompt when its secondary window closes. */

import { expect, it, vi } from 'vitest';
import { createApp, h, nextTick, shallowRef } from 'vue';
import { defineConfirmationDialog, defineTextInputDialog, type ConfirmationDialogElement, type TextInputDialogElement } from '../../element';
import { TextInputDialog } from '../../vue';
import { showDialog, showTextInputDialog } from '../dialog';

it('returns the same unfinished prompt when its secondary window closes', () => {
  const frame = document.body.appendChild(document.createElement('iframe'));
  const child = frame.contentDocument!;
  const popup = child.defaultView!;
  Object.defineProperty(popup, 'opener', { configurable: true, value: window });
  const name = 'test-child-rename';
  defineTextInputDialog(name, child);
  defineTextInputDialog(name, child);
  const host = child.createElement(name) as TextInputDialogElement;
  try {
    expect(customElements.get(name)).toBeUndefined();
    const onConfirm = vi.fn();
    host.settings = { title: 'Rename', message: 'Name', value: 'Before', onConfirm };
    child.body.append(host);
    const field = child.querySelector('dialog input') as HTMLInputElement;
    field.value = 'Unfinished';
    document.body.append(host);
    popup.dispatchEvent(new popup.Event('pagehide'));
    expect(document.querySelector('dialog input')).toBe(field);
    document.querySelector<HTMLButtonElement>('dialog .colored-accent-button')!.click();
    expect(onConfirm).toHaveBeenCalledWith('Unfinished');
    expect(child.querySelector('dialog')).toBeNull();
  } finally {
    host.remove();
    frame.remove();
  }
});

it('preserves a Vue prompt draft and uses the latest callback', async () => {
  const host = document.body.appendChild(document.createElement('div'));
  const settings = shallowRef({ title: 'Rename', value: 'First', message: 'Enter a name', onConfirm: vi.fn() });
  const app = createApp({ render: () => h(TextInputDialog, { settings: settings.value }) });
  app.mount(host);
  try {
    await nextTick();
    const input = document.querySelector('dialog input') as HTMLInputElement;
    input.value = ' Second ';
    input.dispatchEvent(new Event('input'));
    const previous = settings.value.onConfirm;
    settings.value = { ...settings.value, title: 'Edit name', onConfirm: vi.fn() };
    await nextTick();
    expect(document.querySelector('dialog input')).toBe(input);
    document.querySelector<HTMLButtonElement>('dialog .colored-accent-button')!.click();
    expect(settings.value.onConfirm).toHaveBeenCalledWith('Second');
    expect(previous).not.toHaveBeenCalled();
  } finally {
    app.unmount();
    host.remove();
  }
  expect(document.querySelector('dialog')).toBeNull();
});

it('lets an element owner decline dismissal and disconnects the modal with its owner', () => {
  defineConfirmationDialog('test-confirmation-dialog');
  const host = document.createElement('test-confirmation-dialog') as ConfirmationDialogElement;
  const onCancel = vi.fn(), onConfirm = vi.fn();
  host.settings = { title: 'Confirm', message: 'Continue?', onCancel, onConfirm };
  document.body.append(host);
  try {
    const panel = document.querySelector('dialog')!;
    panel.querySelector('button')!.click();
    expect(onCancel).toHaveBeenCalledOnce();
    expect(panel.isConnected).toBe(true);
    host.settings = { ...host.settings, showCancel: false };
    expect(panel.querySelectorAll('button')).toHaveLength(1);
    panel.querySelector('button')!.click();
    expect(onConfirm).toHaveBeenCalledWith();
  } finally {
    host.remove();
  }
  expect(document.querySelector('dialog')).toBeNull();
});

it('retains imperative prompt values and disposes rich content exactly once', async () => {
  const anchor = document.body.appendChild(document.createElement('button'));
  try {
    for (const value of ['', '  untrimmed  ']) {
      const prompt = showTextInputDialog(anchor, { title: 'Value', message: '', value });
      const accept = prompt.element.querySelector<HTMLButtonElement>('.colored-accent-button')!;
      expect(accept.textContent).toBe('Confirm');
      accept.click();
      await expect(prompt.result).resolves.toBe(value);
      prompt.close();
    }
    const cleanup = vi.fn(), onClose = vi.fn();
    const view = showDialog(anchor, { title: 'Details', onClose, mountContent: () => cleanup });
    view.setTitle('More details');
    expect(cleanup).not.toHaveBeenCalled();
    view.close();
    view.close();
    expect(cleanup).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  } finally {
    anchor.remove();
  }
});
