/** Manages pointer movement and resize updates for navigation rail resize. */

import { createSplitterPresentation } from '../splitter/element';
import { SPLITTER_THICKNESS } from '../splitter/presentation';
import type { NavigationRailSettings } from './navigationRail';

export function bindNavigationRailResize(root: HTMLElement, state: () => {
  options: NavigationRailSettings; compact: boolean; collapsible: boolean; end: boolean;
}, apply: (width: number | undefined, compact?: boolean) => void, stopAnimation: () => void) {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const splitter = createSplitterPresentation(doc, 'segment');
  const handle = splitter.element;
  splitter.update('vertical', false);
  handle.classList.add('ui-navigation-rail__resize-handle');
  handle.style.setProperty('--splitter-thickness', `${SPLITTER_THICKNESS}px`);
  handle.tabIndex = 0;
  let finish: (() => void) | undefined;

  function limits() {
    const { options, end } = state();
    const css = win.getComputedStyle(root);
    const collapsed = parseFloat(css.getPropertyValue('--ui-rail-compact-width')) ||
      parseFloat(css.getPropertyValue('--sidebar-collapsed-width')) || 0;
    const max = options.maxWidth ?? win.innerWidth;
    return { min: Math.min(options.minWidth ?? collapsed, max), max,
      direction: (end ? -1 : 1) * (css.direction === 'rtl' ? -1 : 1) };
  }

  function resize(width: number, min: number, max: number) {
    const { compact, collapsible } = state();
    if (width <= min && collapsible) {
      if (!compact) apply(undefined, true);
      return;
    }
    apply(Math.min(max, Math.max(min, width)), compact ? false : undefined);
  }

  handle.onpointerdown = event => {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    finish?.();
    stopAnimation();
    const { min, max, direction } = limits();
    const measured = root.getBoundingClientRect().width;
    const start = state().compact ? min : measured;
    const { pointerId, clientX } = event;
    const listeners = new win.AbortController();
    const { signal } = listeners;
    handle.setPointerCapture?.(pointerId);
    handle.setAttribute('data-active', '');
    const done = () => {
      listeners.abort();
      handle.removeAttribute('data-active');
      finish = undefined;
      if (handle.hasPointerCapture?.(pointerId)) handle.releasePointerCapture(pointerId);
    };
    const end = (next: PointerEvent) => { if (next.pointerId === pointerId) done(); };
    finish = done;
    win.addEventListener('pointermove', next => {
      if (next.pointerId === pointerId) resize(start + (next.clientX - clientX) * direction, min, max);
    }, { signal });
    win.addEventListener('pointerup', end, { signal });
    win.addEventListener('pointercancel', end, { signal });
    win.addEventListener('blur', done, { signal });
    win.addEventListener('resize', done, { signal });
    handle.addEventListener('lostpointercapture', end, { signal });
  };
  handle.ondblclick = () => apply(undefined, false);
  handle.onkeydown = event => {
    if (event.key === 'Home') {
      event.preventDefault();
      apply(undefined, false);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const { min, max, direction } = limits();
      const start = state().compact ? min : root.getBoundingClientRect().width;
      resize(start + (event.key === 'ArrowLeft' ? -8 : 8) * direction, min, max);
    }
  };
  return {
    update(visible: boolean, label: string) {
      if (!visible) { finish?.(); handle.remove(); return; }
      handle.setAttribute('aria-label', label);
      if (!handle.parentNode) root.append(handle);
    },
    cancel() { finish?.(); },
    dispose() { finish?.(); handle.remove(); },
  };
}
