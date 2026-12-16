/** Manages keyboard navigation for flyout. */

import { ControllableValue } from '@fae-suite/core/state';
import { createDomId } from '@fae-suite/core';
import { attachOverlayScope, containsOverlay, overlayHost } from '@fae-suite/core/overlay';
import { attachPopupPosition, type PopupPlacement } from './anchoredPopup';
import { transientOverlayLayer } from './overlayLayers';
import { content, type SurfaceContent } from './surfaces';
import { mountElement } from './control';

export interface FlyoutOptions extends PopupPlacement {
  closeOnEscape?: boolean;
  closeOnOutside?: boolean;
}

const active = new WeakMap<Document, Set<HTMLElement>>();

export function bindFlyout(anchor: HTMLElement, panel: HTMLElement, options: () => FlyoutOptions, close: () => void) {
  const doc = anchor.ownerDocument;
  const win = doc.defaultView!;
  const stack = active.get(doc) ?? new Set();
  active.set(doc, stack);
  stack.add(panel);
  const events = new win.AbortController();
  const { signal } = events;
  const scope = attachOverlayScope(anchor, panel);
  const placement = attachPopupPosition(anchor, panel, options);
  const top = () => Array.from(stack).pop() === panel;
  doc.addEventListener('mousedown', event => {
    if (!top() || options().closeOnOutside === false) return;
    const target = event.composedPath()[0] as Node;
    if (containsOverlay(panel, target) || (anchor !== doc.body && containsOverlay(anchor, target))) return;
    close();
  }, { capture: true, signal });
  const dismiss = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing ||
        !top() || options().closeOnEscape === false) return;
    event.preventDefault();
    close();
    if (anchor.isConnected && anchor !== doc.body) anchor.focus({ preventScroll: true });
  };
  panel.addEventListener('keydown', dismiss, { signal });
  doc.addEventListener('keydown', dismiss, { signal });
  win.addEventListener('pagehide', close, { signal });
  return { position: placement.position, dispose() {
    stack.delete(panel);
    events.abort();
    placement.dispose();
    scope();
  } };
}

export interface FlyoutSettings extends FlyoutOptions {
  label: string;
  content: SurfaceContent;
  className?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
}

function attachFlyout(button: HTMLButtonElement, initial: FlyoutSettings) {
  const panel = button.ownerDocument.createElement('div');
  panel.id = createDomId('ui-flyout');
  panel.style.zIndex = transientOverlayLayer;
  panel.setAttribute('role', 'dialog');
  panel.tabIndex = -1;
  button.type = 'button';
  button.className = 'ui-standard-button';
  button.setAttribute('aria-haspopup', 'dialog');
  let settings = initial;
  let revision = 0;
  const open = new ControllableValue(initial.defaultOpen ?? false);
  let binding: ReturnType<typeof bindFlyout> | undefined;
  function change(next: boolean) {
    if (open.set(next)) update(settings);
    settings.onOpenChange?.(next);
  }
  function update(next: FlyoutSettings) {
    settings = next;
    const visible = open.sync(next.open);
    button.textContent = next.label;
    button.setAttribute('aria-expanded', String(visible));
    panel.className = ['ui-flyout', next.className].filter(Boolean).join(' ');
    panel.setAttribute('aria-label', next.label);
    content(panel, next.content);
    if (visible && !binding) {
      revision++;
      panel.inert = false;
      delete panel.dataset.exiting;
      overlayHost(button).append(panel);
      button.setAttribute('aria-controls', panel.id);
      binding = bindFlyout(button, panel, () => settings, () => change(false));
      panel.focus({ preventScroll: true });
    } else if (!visible && binding) {
      button.removeAttribute('aria-controls');
      binding.dispose();
      binding = undefined;
      panel.inert = true;
      panel.dataset.exiting = '';
      const exit = panel.getAnimations?.().find(a => 'animationName' in a && a.animationName === 'ui-popup-collapse');
      const current = revision;
      const remove = () => { if (revision === current && !binding) panel.remove(); };
      if (exit) void exit.finished.then(remove, remove);
      else remove();
    } else binding?.position();
  }
  button.onclick = () => change(!binding);
  update(initial);
  return { update, dispose() {
    binding?.dispose();
    panel.remove();
    button.onclick = null;
  } };
}

export function createFlyout(host: HTMLElement, settings: FlyoutSettings) {
  return mountElement(host, 'button', attachFlyout, settings);
}
