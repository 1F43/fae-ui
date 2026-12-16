/** Mounts the dialog shell and connects it to focus and dismissal behavior. */

import { createDomId } from '@fae-suite/core';
import { attachDialog, focusedElement, openModal } from '@fae-suite/core/dialog';
import { CloseIcon } from '../icons/navigation';
import { renderIcon } from '../renderIcon';
import { attachOverlayScope, overlayHost } from '@fae-suite/core/overlay';
import { createTranslator, type Translator } from '../../localization/locale';

import type { DialogOptions } from './settings';

export function makeShell(
  anchor: HTMLElement,
  compact: boolean,
  options: () => DialogOptions,
  requestClose: () => void,
  useHost: boolean,
  onDocumentChange?: () => void,
  onHidden?: () => void,
) {
  const doc = anchor.ownerDocument;
  const backdrop = doc.createElement('div');
  backdrop.className = compact ? 'app-dialog-overlay' : 'app-dialog-backdrop';
  const panel = doc.createElement('dialog');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.tabIndex = -1;
  backdrop.append(panel);
  const native = typeof panel.showModal === 'function';
  let owner = doc;
  let stopScope: (() => void) | undefined;
  let stopFocus: (() => void) | undefined;
  let opened = false;
  let exit = 0;
  let resolveRestore: (() => boolean) | undefined;
  let topmost = () => panel.matches(':modal');
  function read() {
    const settings = options();
    return {
      closeOnEscape: settings.closeOnEscape !== false,
      onClose: requestClose,
      initialFocus: settings.initialFocus?.(),
      restoreFocus: resolveRestore ?? (typeof settings.restoreFocus === 'boolean' ? settings.restoreFocus : undefined),
    };
  }
  function dismiss(event: MouseEvent) {
    if (!topmost() || options().closeOnBackdrop === false) return;
    if (event.target !== backdrop && event.target !== panel) return;
    const rect = panel.getBoundingClientRect();
    const outside = event.target === backdrop || event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;
    const target = event.target === backdrop ? backdrop : panel;
    if (outside && options().shouldCloseOnInteractOutside?.(target) !== false) requestClose();
  }
  function open() {
    opened = true;
    const opener = focusedElement(owner);
    let resolved = false;
    let restore = false;
    resolveRestore = () => {
      if (resolved) return restore;
      resolved = true;
      const preference = options().restoreFocus;
      const target = typeof preference === 'function' ? preference() : preference;
      restore = typeof target === 'boolean' ? target : target === undefined;
      if (target && typeof target !== 'boolean') queueMicrotask(() => {
        if (target.isConnected) target.focus({ preventScroll: true });
      });
      return restore;
    };
    if (native) backdrop.classList.add('ui-dialog-native-host');
    const host = native && useHost ? anchor : overlayHost(anchor);
    if (backdrop.parentElement !== host) host.append(backdrop);
    stopScope = attachOverlayScope(anchor, backdrop);
    if (native) {
      stopFocus = openModal(panel, read, opener);
    } else {
      const focus = attachDialog(panel, read, opener);
      panel.setAttribute('open', '');
      stopFocus = focus.dispose;
      topmost = focus.isTopmost;
    }
    backdrop.addEventListener('mousedown', dismiss);
    panel.onclose = () => {
      if (!panel.open) requestClose();
    };
    if (owner.defaultView?.opener) owner.defaultView.addEventListener('pagehide', windowClosing);
  }
  function windowClosing() {
    if (!anchor.isConnected || anchor.ownerDocument === owner) {
      requestClose();
      return;
    }
    unbind();
    owner = anchor.ownerDocument;
    open();
    onDocumentChange?.();
  }
  function unbind() {
    if (!opened) return;
    opened = false;
    owner.defaultView?.removeEventListener('pagehide', windowClosing);
    panel.onclose = null;
    backdrop.removeEventListener('mousedown', dismiss);
    stopFocus?.();
    stopScope?.();
    panel.removeAttribute('open');
  }
  function hide() {
    unbind();
    backdrop.remove();
    onHidden?.();
  }
  function animateExit(done: () => void) {
    const revision = ++exit;
    if (!opened || options().animate === false) return done();
    panel.dataset.exiting = '';
    const animations = panel.getAnimations?.().filter(animation =>
      'animationName' in animation && String(animation.animationName).startsWith('ui-dialog-exit')) ?? [];
    if (!animations.length) return done();
    void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (revision === exit) done();
    });
  }
  function setOpen(value: boolean) {
    if (value) {
      exit++;
      delete panel.dataset.exiting;
      if (!opened) open();
    } else if (opened && !panel.hasAttribute('data-exiting')) animateExit(hide);
  }
  function dispose() {
    exit++;
    hide();
  }
  return { panel, open, setOpen, animateExit, dispose, id: createDomId('ui-dialog') };
}

export function closeButton(doc: Document) {
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'app-dialog-close';
  button.append(renderIcon(doc, CloseIcon({ size: 'var(--dialog-close-icon-size, var(--action-icon-size))' })));
  return button;
}
export function localeBinding<S extends Pick<DialogOptions, 'localeScope' | 'messages' | 't'>>(
  paint: (t: Translator) => void,
) {
  let previous: S | undefined, stop: (() => void) | undefined;
  function refresh() {
    if (previous) paint(previous.t ?? createTranslator(previous.localeScope?.locale, previous.messages));
  }
  return {
    update(next: S) {
      const changed = previous?.localeScope !== next.localeScope;
      previous = next;
      if (changed) {
        stop?.();
        stop = next.localeScope?.subscribe(refresh);
      }
      refresh();
    },
    dispose() {
      stop?.();
    },
  };
}
