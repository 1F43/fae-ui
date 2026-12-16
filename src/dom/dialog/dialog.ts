/** Manages dismissal for dialog. */

import { ControllableValue } from '@fae-suite/core/state';
import { attachScrollArea } from '../scrollArea';

import type { DialogSettings, SheetOptions } from './settings';
import { setSurfaceElevation } from '../surfaceElevation';
import { bindSheet } from './sheet';
import { closeButton, localeBinding, makeShell } from './shell';

export function mountDialog(
  anchor: HTMLElement,
  initial: DialogSettings,
  useHost: boolean,
  slots?: { title: HTMLHeadingElement; content: HTMLDivElement },
) {
  const doc = anchor.ownerDocument;
  let settings = initial,
    disposed = false;
  let internallyOpen = initial.sheet ? initial.open ?? true : true;
  const requestClose = () => {
    if (shell.panel.hasAttribute('data-exiting')) return;
    if (settings.sheet && settings.open === undefined) {
      internallyOpen = false;
      shell.setOpen(false);
    }
    settings.onClose?.();
  };
  const shell = makeShell(anchor, false, () => settings.sheet?.preventDismissal
    ? { ...settings, closeOnBackdrop: false, closeOnEscape: false } : settings, requestClose, useHost, bindDocument);
  let sheet: ReturnType<typeof bindSheet> | undefined;
  const header = doc.createElement('header'),
    title = slots?.title ?? doc.createElement('h2'),
    frame = doc.createElement('div'),
    content = slots?.content ?? doc.createElement('div');
  header.className = 'app-dialog-header';
  title.id = shell.id + '-title';
  shell.panel.setAttribute('aria-labelledby', title.id);
  frame.className = 'app-dialog-content ui-dialog-scroll';
  content.className = 'app-dialog-content-viewport';
  frame.append(content);
  header.append(title);
  shell.panel.append(header, frame);
  const button = closeButton(doc);
  button.onclick = requestClose;
  const locale = localeBinding<DialogSettings>((t) => button.setAttribute('aria-label', t('Close')));
  let stopScroll: (() => void) | undefined,
    stopContent: void | (() => void),
    mounted: DialogSettings['mountContent'] | undefined;
  let observer: MutationObserver | undefined;
  function changed(records: MutationRecord[]) {
    if (
      records.some((record) => {
        const target = record.target as Element;
        if (target.closest('[role=dialog]') !== shell.panel) return false;
        if (record.type === 'attributes')
          return (
            target.classList.contains('app-dialog-actions') ||
            record.oldValue?.split(/\s+/).includes('app-dialog-actions')
          );
        if (target.classList.contains('app-dialog-actions')) return true;
        return [...record.addedNodes, ...record.removedNodes].some(
          (node) =>
            node.nodeType === 1 &&
            ((node as Element).matches('.app-dialog-actions') ||
              (node as Element).querySelector('.app-dialog-actions')),
        );
      })
    )
      syncVariant();
  }
  let panelClasses: string | undefined;
  function syncVariant() {
    const confirmation = settings.variant
      ? settings.variant === 'confirmation'
      : Array.from(content.querySelectorAll('.app-dialog-actions > :nth-child(2)')).some(
          (action) => action.closest('[role=dialog]') === shell.panel,
        );
    const classes = [
      'ui-native-dialog',
      'app-dialog-panel',
      'app-dialog-panel--' + (confirmation ? 'confirmation' : 'default'),
      settings.className,
    ]
      .filter(Boolean)
      .join(' ');
    if (panelClasses !== classes) {
      shell.panel.className = classes;
      panelClasses = classes;
    }
    setSurfaceElevation(shell.panel, settings.elevation);
    if (confirmation) button.remove();
    else if (!button.parentNode) header.append(button);
  }
  function update(next: DialogSettings) {
    settings = next;
    if (
      !slots &&
      (typeof next.title === 'string' ? title.textContent !== next.title : title.firstChild !== next.title)
    )
      title.replaceChildren(next.title);
    locale.update(next);
    if (!slots && mounted !== next.mountContent) {
      stopContent?.();
      content.replaceChildren();
      mounted = next.mountContent;
      stopContent = mounted(content);
    }
    syncVariant();
    shell.panel.toggleAttribute('data-motion-disabled', next.animate === false);
    if (next.sheet) {
      sheet ??= bindSheet(shell.panel, requestClose);
      sheet.update(next.sheet, next.t);
    } else if (sheet) sheet.update();
    shell.setOpen(next.open ?? internallyOpen);
    if (!next.variant && !observer) {
      observer = new content.ownerDocument.defaultView!.MutationObserver(changed);
      observer.observe(content, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeOldValue: true,
        attributeFilter: ['class'],
      });
    } else if (next.variant && observer) {
      observer.disconnect();
      observer = undefined;
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    sheet?.dispose();
    locale.dispose();
    stopScroll?.();
    try {
      stopContent?.();
    } finally {
      shell.dispose();
    }
  }
  function bindDocument() {
    observer?.disconnect();
    observer = undefined;
    update(settings);
    stopScroll?.();
    stopScroll = attachScrollArea(frame, content);
  }
  try {
    update(initial);
    stopScroll = attachScrollArea(frame, content);
  } catch (e) {
    dispose();
    throw e;
  }
  return { element: shell.panel, update, dispose, close: () => shell.animateExit(dispose) };
}
export function createDialog(host: HTMLElement, settings: DialogSettings) {
  return mountDialog(host, settings, true);
}
export interface SheetSettings extends Omit<DialogSettings, 'sheet' | 'variant'>, SheetOptions {
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
}
export function sheetDialogSettings(settings: SheetSettings, open = settings.open): DialogSettings {
  return {
    ...settings, open, sheet: settings, variant: 'default',
    onClose() { settings.onClose?.(); settings.onOpenChange?.(false); },
  };
}
export function createSheet(host: HTMLElement, initial: SheetSettings) {
  const open = new ControllableValue(initial.defaultOpen ?? true);
  function bind(settings: SheetSettings) {
    const next = sheetDialogSettings(settings, open.sync(settings.open));
    const close = next.onClose;
    next.onClose = () => {
      if (open.set(false)) view.update(bind(settings));
      close?.();
    };
    return next;
  }
  const view = createDialog(host, bind(initial));
  return { element: view.element, update(settings: SheetSettings) { view.update(bind(settings)); }, dispose: view.dispose };
}
export function showDialog(anchor: HTMLElement, initial: DialogSettings) {
  let settings = initial,
    closed = false;
  function close() {
    if (closed) return;
    closed = true;
    view.close();
    settings.onClose?.();
  }
  const view = mountDialog(anchor, { ...settings, onClose: close }, false);
  function update(next: DialogSettings) {
    settings = next;
    view.update({ ...next, onClose: close });
  }
  return {
    element: view.element,
    update,
    setTitle(title: string) {
      update({ ...settings, title });
    },
    close,
  };
}
