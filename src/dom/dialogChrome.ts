/** Manages click actions and dismissal for dialog chrome. */

import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';
import { createIcon } from './icon';
export interface DialogButtonSettings {
  label: string;
  content?: SurfaceContent;
  onClick(): void;
}
function headerButton(root: HTMLButtonElement, initial: DialogButtonSettings, close: boolean) {
  root.type = 'button';
  root.className = close ? 'dialog-close-button' : 'dialog-header-action-button';
  const icon = close ? createIcon(root, { name: 'CloseIcon' }) : undefined;
  function update(next: DialogButtonSettings) {
    root.setAttribute('aria-label', next.label);
    root.onclick = next.onClick;
    if (!close) content(root, next.content);
  }
  update(initial);
  return {
    update,
    dispose() {
      root.onclick = null;
      icon?.dispose();
    },
  };
}
export const attachDialogCloseButton = (root: HTMLButtonElement, s: DialogButtonSettings) =>
  headerButton(root, s, true);
export const attachDialogHeaderActionButton = (root: HTMLButtonElement, s: DialogButtonSettings) =>
  headerButton(root, s, false);
export const createCloseButton = (host: HTMLElement, s: DialogButtonSettings) =>
  mountElement(host, 'button', attachDialogCloseButton, s);
export const createHeaderActionButton = (host: HTMLElement, s: DialogButtonSettings) =>
  mountElement(host, 'button', attachDialogHeaderActionButton, s);
export const createDialogCloseButton = createCloseButton;
export const createDialogHeaderActionButton = createHeaderActionButton;
export interface DialogHeaderSettings {
  title: SurfaceContent;
  titleIcon?: SurfaceContent;
  actions?: SurfaceContent;
  closeLabel?: string;
  onClose(): void;
}
export function attachDialogHeader(root: HTMLElement, initial: DialogHeaderSettings) {
  const doc = root.ownerDocument,
    title = doc.createElement('div'),
    text = doc.createElement('span'),
    actions = doc.createElement('div'),
    slot = doc.createElement('span');
  root.className = 'dialog-standard-header';
  title.className = 'dialog-standard-title';
  text.className = 'dialog-standard-title-text';
  actions.className = 'dialog-standard-header-actions';
  slot.style.display = 'contents';
  root.append(title, actions);
  title.append(text);
  actions.append(slot);
  const close = createDialogCloseButton(actions, {
    label: initial.closeLabel ?? 'Close dialog',
    onClick: initial.onClose,
  });
  function update(next: DialogHeaderSettings) {
    title.replaceChildren(...(next.titleIcon ? [next.titleIcon, text] : [text]));
    content(text, next.title);
    content(slot, next.actions);
    close.update({ label: next.closeLabel ?? 'Close dialog', onClick: next.onClose });
  }
  update(initial);
  return {
    update,
    dispose() {
      close.dispose();
      root.replaceChildren();
    },
  };
}
export const createDialogHeader = (host: HTMLElement, s: DialogHeaderSettings) =>
  mountElement(host, 'div', attachDialogHeader, s);
