/** Manages focus entry and focus exit for toast. */

import { mountElement } from './control';
import { statusIcon } from './icons/status';
import { CloseIcon } from './icons/navigation';
import { renderIcon } from './renderIcon';
import { setSurfaceElevation, type SurfaceElevation } from './surfaceElevation';

export interface ToastSettings {
  title: string;
  elevation?: SurfaceElevation;
  tone?: 'info' | 'success' | 'warning' | 'error';
  details?: readonly string[];
  icon?: Node;
  accessory?: Node;
  onDismiss(): void;
  onOpen?(): void;
  onPauseChange?(paused: boolean, reason: 'pointer' | 'focus'): void;
  swipeToDismiss?: boolean;
  closeLabel?: string;
  action?: { label: string; run(): void };
}
export function attachToast(
  root: HTMLElement,
  initial: ToastSettings,
  projected?: { icon: HTMLElement; accessory: HTMLElement },
) {
  const doc = root.ownerDocument;
  function part(tag: 'span' | 'div', suffix: string, parent: HTMLElement) {
    const node = doc.createElement(tag);
    node.className = 'notification-toast-' + suffix;
    parent.append(node);
    return node;
  }
  const icon = projected?.icon ?? doc.createElement('span');
  icon.className = 'notification-toast-icon';
  root.append(icon);
  const content = part('div', 'content', root),
    heading = part('div', 'heading', content);
  icon.classList.add('app-hint-message__icon');
  const title = part('span', 'title', heading),
    accessory = projected?.accessory ?? doc.createElement('span'),
    details = part('div', 'details', content);
  accessory.className = 'notification-toast-instrument';
  const action = doc.createElement('button'),
    close = doc.createElement('button');
  close.type = action.type = 'button';
  action.className = 'notification-toast-action';
  close.className = 'notification-toast-close';
  close.append(renderIcon(doc, CloseIcon({ size: 'var(--icon-size)' })));
  root.append(close);
  let settings = initial;
  let defaultIcon: Element | undefined;
  let displayedTone: ToastSettings['tone'];
  let previousDetails: ToastSettings['details'];
  let swipe: { pointer: number; x: number; y: number; offset: number } | undefined;
  let suppressClick = false;
  root.onclick = () => { if (!suppressClick) settings.onOpen?.(); };
  root.onpointerenter = event => {
    if (event.pointerType !== 'touch') settings.onPauseChange?.(true, 'pointer');
  };
  root.onpointerleave = event => {
    if (event.pointerType !== 'touch') settings.onPauseChange?.(false, 'pointer');
  };
  function onFocusIn(event: FocusEvent) {
    if (!root.contains(event.relatedTarget as Node | null)) settings.onPauseChange?.(true, 'focus');
  }
  function onFocusOut(event: FocusEvent) {
    if (!root.contains(event.relatedTarget as Node | null)) settings.onPauseChange?.(false, 'focus');
  }
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('focusout', onFocusOut);
  root.onpointerdown = event => {
    suppressClick = false;
    if (!settings.swipeToDismiss || event.pointerType !== 'touch' || !event.isPrimary) return;
    swipe = { pointer: event.pointerId, x: event.clientX, y: event.clientY, offset: 0 };
  };
  root.onpointermove = event => {
    if (!swipe || swipe.pointer !== event.pointerId) return;
    const x = event.clientX - swipe.x, y = event.clientY - swipe.y;
    if (!swipe.offset && Math.abs(y) > 10 && Math.abs(y) > Math.abs(x)) { swipe = undefined; return; }
    if (Math.abs(x) < 10 && !swipe.offset) return;
    if (!swipe.offset) root.setPointerCapture?.(event.pointerId);
    swipe.offset = x;
    root.style.setProperty('--toast-swipe-offset', x + 'px');
    suppressClick = true;
  };
  function endSwipe(event: PointerEvent) {
    if (!swipe || swipe.pointer !== event.pointerId) return;
    const dismissed = event.type === 'pointerup' && Math.abs(swipe.offset) >= Math.min(80, root.offsetWidth * .35);
    swipe = undefined;
    root.style.removeProperty('--toast-swipe-offset');
    if (dismissed) settings.onDismiss();
  }
  root.onpointerup = root.onpointercancel = root.onlostpointercapture = endSwipe;
  root.onkeydown = (e) => {
    if (settings.onOpen && e.target === root && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      settings.onOpen();
    }
  };
  close.onclick = (e) => {
    e.stopPropagation();
    settings.onDismiss();
  };
  action.onclick = (e) => {
    e.stopPropagation();
    settings.action?.run();
  };
  function update(next: ToastSettings) {
    settings = next;
    root.className = 'notification-toast is-' + (next.tone ?? 'info') + (next.onOpen ? ' is-openable' : '');
    root.toggleAttribute('data-swipe-to-dismiss', !!next.swipeToDismiss);
    setSurfaceElevation(root, next.elevation);
    if (next.onOpen) {
      root.setAttribute('role', 'button');
      root.tabIndex = 0;
    } else {
      root.removeAttribute('role');
      root.removeAttribute('tabindex');
    }
    if (title.textContent !== next.title) title.textContent = next.title;
    if (next.icon) {
      defaultIcon?.remove();
      defaultIcon = undefined;
      if (icon !== next.icon && icon.firstChild !== next.icon) icon.replaceChildren(next.icon);
    } else if (!defaultIcon || displayedTone !== next.tone) {
      displayedTone = next.tone;
      defaultIcon = renderIcon(doc, statusIcon(next.tone ?? 'info'));
      icon.replaceChildren(defaultIcon);
    }
    if (next.accessory) {
      if (accessory !== next.accessory && accessory.firstChild !== next.accessory)
        accessory.replaceChildren(next.accessory);
      heading.append(accessory);
    } else accessory.remove();
    if (next.details?.length && next.details !== previousDetails) {
      details.replaceChildren(
        ...next.details.map((line, i) => {
          const node = doc.createElement('div');
          node.className = i ? 'notification-toast-extra-detail' : 'notification-toast-message';
          node.textContent = line;
          return node;
        }),
      );
      content.append(details);
    } else if (!next.details?.length) details.remove();
    previousDetails = next.details;
    if (next.action) {
      action.textContent = next.action.label;
      if (!action.parentNode) close.before(action);
    } else action.remove();
    close.setAttribute('aria-label', next.closeLabel ?? 'Dismiss notification');
  }
  update(initial);
  return {
    update,
    dispose() {
      root.onclick = root.onkeydown = null;
      root.onpointerenter = root.onpointerleave = root.onpointerdown = root.onpointermove =
        root.onpointerup = root.onpointercancel = root.onlostpointercapture = null;
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('focusout', onFocusOut);
      root.replaceChildren();
    },
  };
}
export const createToast = (host: HTMLElement, settings: ToastSettings) =>
  mountElement(host, 'div', attachToast, settings);
