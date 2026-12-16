/** Manages pointer gestures, focus entry, and keyboard navigation for toolbar panel. */

import { createDomId, themePixels } from '@fae-suite/core';
import { trackPopupPosition } from './popupPosition';
import { attachOverlayScope, containsOverlay, overlayHost } from '@fae-suite/core/overlay';
import { attachScrollArea } from './scrollArea';
import { placeAnchoredMenu, popupSize, type MenuAlignment, type MenuSide } from './contextMenuPlacement';

export interface ToolbarPanelSlots {
  body: HTMLElement;
  footer: HTMLElement;
  close(): void;
}

export interface ToolbarPanelOptions {
  label: string;
  side?: MenuSide;
  align?: MenuAlignment;
  maxHeight?: number;
  panelClassName?: string;
  ownsEvent?(event: Event): boolean;
  mountContent?: (slots: ToolbarPanelSlots) => void | (() => void);
}

export function openToolbarPanel(anchor: HTMLButtonElement, initial: ToolbarPanelOptions, dismiss: () => void) {
  const doc = anchor.ownerDocument;
  const win = doc.defaultView!;
  const panel = doc.createElement('div');
  const frame = doc.createElement('div');
  const body = doc.createElement('div');
  const footer = doc.createElement('div');
  panel.id = createDomId('ui-toolbar-panel');
  panel.setAttribute('role', 'dialog');
  panel.tabIndex = -1;
  frame.className = 'ui-toolbar-panel__scroll ui-scroll-edge';
  body.className = 'ui-toolbar-panel__body';
  footer.className = 'ui-toolbar-panel__footer';
  frame.append(body);
  panel.append(frame, footer);
  overlayHost(anchor).append(panel);
  const detach = attachOverlayScope(anchor, panel);
  const stop = attachScrollArea(frame, body, { axis: 'y', observeContent: true });
  let settings = initial;

  function position() {
    const rect = (anchor.closest('.ui-toolbar-flyout') ?? anchor).getBoundingClientRect();
    const style = win.getComputedStyle(panel);
    const gap = themePixels(style, '--panel-padding', 0);
    const placement = placeAnchoredMenu(rect, popupSize(panel), win, settings.side ?? 'bottom',
      gap, style.direction === 'rtl', settings.align, undefined, themePixels(style, '--overlay-edge-gap', 8));
    panel.dataset.side = placement.side;
    panel.style.left = placement.x + 'px';
    panel.style.top = placement.y + 'px';
    const height = placement.side === 'top' ? rect.top :
      placement.side === 'bottom' ? win.innerHeight - rect.bottom : win.innerHeight;
    panel.style.setProperty('--_available-height', Math.max(0, height - 2 * gap) + 'px');
  }
  function close() {
    dismiss();
    if (anchor.isConnected) anchor.focus({ preventScroll: true });
  }
  function outside(event: Event) {
    const target = event.target as Node;
    if (!settings.ownsEvent?.(event) && !anchor.contains(target) && !containsOverlay(panel, target)) dismiss();
  }
  function update(next: ToolbarPanelOptions) {
    const reposition = settings.side !== next.side || settings.align !== next.align || settings.maxHeight !== next.maxHeight;
    settings = next;
    panel.className = ['ui-toolbar-panel', next.panelClassName].filter(Boolean).join(' ');
    panel.setAttribute('aria-label', next.label);
    if (next.maxHeight === undefined) panel.style.removeProperty('--toolbar-panel-max-height');
    else panel.style.setProperty('--toolbar-panel-max-height', next.maxHeight + 'px');
    if (reposition) tracker.schedule();
  }
  const tracker = trackPopupPosition(anchor, panel, position, { deferResize: true });
  update(initial);
  const release = initial.mountContent?.({ body, footer, close });
  position();
  const { signal } = tracker;
  doc.addEventListener('pointerdown', outside, { signal });
  doc.addEventListener('focusin', outside, { signal });
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }, { signal });
  panel.focus({ preventScroll: true });
  queueMicrotask(() => {
    if (!signal.aborted && doc.activeElement === panel)
      body.querySelector<HTMLElement>('button:enabled, input:enabled, select:enabled, textarea:enabled, [tabindex="0"]')?.focus({ preventScroll: true });
  });
  return {
    id: panel.id,
    update,
    dispose() {
      tracker.dispose();
      release?.();
      stop();
      detach();
      panel.remove();
    },
  };
}
