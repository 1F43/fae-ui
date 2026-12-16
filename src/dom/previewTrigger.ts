/** Manages focus entry, focus exit, and pointer gestures for preview trigger. */

import { createDomId } from '@fae-suite/core';
import { attachScrollArea } from './scrollArea';
import { mountElement } from './control';
import { showAnchoredPopup } from './anchoredPopup';
import { createTooltipDelayScope } from './richTooltip';
import type { MenuAlignment, MenuSide } from './contextMenuPlacement';
import { content, type SurfaceContent } from './surfaces';

export interface PreviewTriggerSettings {
  trigger: Node;
  content: SurfaceContent;
  label?: string;
  delay?: number;
  closeDelay?: number;
  longPressDelay?: number;
  disabled?: boolean;
  side?: MenuSide;
  align?: MenuAlignment;
  sideOffset?: number;
  className?: string;
  contentClassName?: string;
  onOpenChange?(open: boolean): void;
}

const scopes = new WeakMap<Document, ReturnType<typeof createTooltipDelayScope>>();
const focusable = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

type PreviewSettings = Omit<PreviewTriggerSettings, 'trigger'> & { trigger?: Node };

export function attachPreviewTrigger(root: HTMLSpanElement, initial: PreviewSettings) {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const events = new win.AbortController();
  const anchor = doc.createElement('span');
  const popup = doc.createElement('span');
  const viewport = doc.createElement('span');
  const body = doc.createElement('span');
  popup.id = createDomId('ui-preview');
  popup.tabIndex = -1;
  popup.setAttribute('role', 'group');
  viewport.className = 'ui-preview-viewport ui-scroll-viewport';
  body.className = 'ui-preview-content';
  viewport.append(body);
  popup.append(viewport);
  root.append(anchor);
  const scope = scopes.get(doc) ?? createTooltipDelayScope();
  scopes.set(doc, scope);
  let settings = initial;
  let view: ReturnType<typeof showAnchoredPopup> | undefined;
  let retiring: ReturnType<typeof showAnchoredPopup> | undefined;
  let stopScroll: (() => void) | undefined;
  let timer: number | undefined;
  let start: { x: number; y: number } | undefined;
  let suppress = false;
  let restore = false;
  let pointerInside = false;
  let focusedInside = false;
  const listen = { signal: events.signal };

  function close(restoreFocus = false, notify = true) {
    win.clearTimeout(timer);
    if (!view) return;
    const trigger = anchor.querySelector<HTMLElement>(focusable);
    if (trigger?.getAttribute('aria-controls') === popup.id) trigger.removeAttribute('aria-controls');
    const leaving = view;
    view = undefined;
    stopScroll?.();
    stopScroll = undefined;
    if (notify) {
      retiring = leaving;
      popup.inert = true;
      popup.setAttribute('aria-hidden', 'true');
      popup.dataset.previewExiting = '';
      const animation = popup.getAnimations?.().find(item => 'animationName' in item && item.animationName === 'ui-popup-collapse');
      if (animation) void animation.finished.then(detach, detach);
      else detach();
    } else leaving.dispose();
    function detach() {
      if (retiring !== leaving) return;
      retiring = undefined;
      leaving.dispose();
    }
    scope.closed();
    if (restoreFocus && trigger) {
      restore = true;
      trigger.focus({ preventScroll: true });
      restore = false;
    }
    if (notify) settings.onOpenChange?.(false);
  }
  function open() {
    if (view || settings.disabled) return;
    popup.inert = false;
    popup.removeAttribute('aria-hidden');
    delete popup.dataset.previewExiting;
    if (retiring) {
      view = retiring;
      retiring = undefined;
      view.position();
    } else {
      root.append(popup);
      if (popup.showPopover) {
        popup.popover = 'manual';
        popup.showPopover();
      }
      view = showAnchoredPopup(anchor, popup, () => ({
        side: settings.side ?? 'top', align: settings.align ?? 'center', offset: settings.sideOffset, inline: true,
      }));
    }
    stopScroll = attachScrollArea(popup, viewport, { observeContent: true });
    const trigger = anchor.querySelector<HTMLElement>(focusable);
    if (trigger && !trigger.hasAttribute('aria-controls')) trigger.setAttribute('aria-controls', popup.id);
    scope.opened();
    settings.onOpenChange?.(true);
  }
  function scheduleOpen() {
    win.clearTimeout(timer);
    if (settings.disabled || view || restore) return;
    const wait = scope.delay(settings.delay ?? 600);
    if (wait <= 0) open();
    else timer = win.setTimeout(open, wait);
  }
  function scheduleClose() {
    win.clearTimeout(timer);
    if (view && !pointerInside && !focusedInside) timer = win.setTimeout(() => close(), settings.closeDelay ?? 200);
  }
  root.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    pointerInside = true;
    scheduleOpen();
  }, listen);
  root.addEventListener('pointerout', event => {
    if (event.pointerType === 'touch') return;
    if (event.relatedTarget instanceof win.Node && root.contains(event.relatedTarget)) return;
    pointerInside = false;
    scheduleClose();
  }, listen);
  root.addEventListener('focusin', () => { focusedInside = true; scheduleOpen(); }, listen);
  root.addEventListener('focusout', event => {
    if (event.relatedTarget instanceof win.Node && root.contains(event.relatedTarget)) return;
    focusedInside = false;
    scheduleClose();
  }, listen);
  root.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || settings.disabled || !anchor.contains(event.target as Node)) return;
    suppress = false;
    start = { x: event.clientX, y: event.clientY };
    win.clearTimeout(timer);
    timer = win.setTimeout(() => { suppress = true; open(); }, settings.longPressDelay ?? 500);
  }, listen);
  function endPress() {
    if (start) win.clearTimeout(timer);
    start = undefined;
  }
  root.addEventListener('pointerup', endPress, listen);
  root.addEventListener('pointercancel', endPress, listen);
  root.addEventListener('pointermove', event => {
    if (start && Math.hypot(start.x - event.clientX, start.y - event.clientY) > 10) endPress();
  }, listen);
  root.addEventListener('contextmenu', event => { if (start || suppress) event.preventDefault(); }, listen);
  anchor.addEventListener('click', event => {
    if (!suppress) return;
    event.preventDefault();
    event.stopPropagation();
    suppress = false;
  }, { ...listen, capture: true });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && view) {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  }, listen);
  doc.addEventListener('pointerdown', event => {
    if (!event.composedPath().includes(root)) close();
  }, { ...listen, capture: true });

  function update(next: PreviewSettings) {
    if (next.trigger !== settings.trigger || next.disabled) close();
    settings = next;
    root.className = ['ui-preview-trigger', next.className].filter(Boolean).join(' ');
    anchor.className = 'ui-preview-anchor';
    popup.className = ['symbol-selector-dropdown', 'ui-preview-popover', next.contentClassName].filter(Boolean).join(' ');
    if (next.label) popup.setAttribute('aria-label', next.label);
    else popup.removeAttribute('aria-label');
    content(anchor, next.trigger);
    content(body, next.content);
    view?.position();
  }
  update(initial);
  return { update, dispose() {
    events.abort();
    close(false, false);
    retiring?.dispose();
    retiring = undefined;
    root.replaceChildren();
  } };
}

export function createPreviewTrigger(host: HTMLElement, settings: PreviewTriggerSettings) {
  return mountElement(host, 'span', attachPreviewTrigger, settings);
}
