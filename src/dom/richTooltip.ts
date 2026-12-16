/** Manages focus entry, focus exit, and pointer gestures for rich tooltip. */

import { createDomId, themePixels } from '@fae-suite/core';
import { overlayHost, attachOverlayScope } from '@fae-suite/core/overlay';
import { transientTooltipLayer } from './overlayLayers';
import { getTriggerText, isContentClipped } from './clippedText';
import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';

export function createTooltipDelayScope(skipDelay = 300) {
  let until = 0;
  return {
    opened() {
      until = Infinity;
    },
    closed() {
      until = Date.now() + skipDelay;
    },
    delay(base: number) {
      return Date.now() < until ? 0 : base;
    },
  };
}
export interface RichTooltipSettings {
  delayScope?: ReturnType<typeof createTooltipDelayScope>;
  content?: SurfaceContent;
  overflowOnly?: boolean;
  delayDuration?: number;
  side?: 'top' | 'bottom' | 'left' | 'right';
  sideOffset?: number;
  disabled?: boolean;
  disableHoverableContent?: boolean;
  contentClassName?: string;
}
export function attachRichTooltip(region: HTMLElement, initial: RichTooltipSettings) {
  const doc = region.ownerDocument,
    win = doc.defaultView!,
    events = new win.AbortController(),
    { signal } = events;
  let settings = initial,
    anchor: HTMLElement | undefined,
    popup: HTMLElement | undefined,
    stop: (() => void) | undefined,
    timer: number | undefined,
    hide: number | undefined;
  function close() {
    win.clearTimeout(timer);
    win.clearTimeout(hide);
    timer = hide = undefined;
    if (popup && anchor) {
      settings.delayScope?.closed();
      const ids = anchor
        .getAttribute('aria-describedby')
        ?.split(/\s+/)
        .filter((x) => x !== popup!.id)
        .join(' ');
      if (ids) anchor.setAttribute('aria-describedby', ids);
      else anchor.removeAttribute('aria-describedby');
    }
    stop?.();
    stop = undefined;
    popup?.remove();
    popup = undefined;
    anchor = undefined;
  }
  function position() {
    if (!anchor || !popup) return;
    const a = anchor.getBoundingClientRect(),
      b = popup.getBoundingClientRect(),
      style = win.getComputedStyle(popup),
      inset = themePixels(style, '--tooltip-edge-gap', 4),
      offset = settings.sideOffset ?? themePixels(style, '--rich-tooltip-offset', 8);
    let side = settings.side ?? 'top';
    if (side === 'top' && a.top < b.height + offset && win.innerHeight - a.bottom > a.top) side = 'bottom';
    else if (
      side === 'bottom' &&
      win.innerHeight - a.bottom < b.height + offset &&
      a.top > win.innerHeight - a.bottom
    )
      side = 'top';
    else if (side === 'left' && a.left < b.width + offset) side = 'right';
    else if (side === 'right' && win.innerWidth - a.right < b.width + offset) side = 'left';
    const x =
      side === 'left'
        ? a.left - b.width - offset
        : side === 'right'
          ? a.right + offset
          : a.left + (a.width - b.width) / 2;
    const y =
      side === 'top'
        ? a.top - b.height - offset
        : side === 'bottom'
          ? a.bottom + offset
          : a.top + (a.height - b.height) / 2;
    popup.style.left = Math.max(inset, Math.min(x, win.innerWidth - b.width - inset)) + 'px';
    popup.style.top = Math.max(inset, Math.min(y, win.innerHeight - b.height - inset)) + 'px';
    popup.dataset.side = side;
  }
  function open() {
    timer = undefined;
    if (!anchor?.isConnected || settings.disabled) return close();
    const value = settings.overflowOnly ? getTriggerText(anchor) : settings.content;
    if (!value) return close();
    if (!popup) {
      settings.delayScope?.opened();
      popup = doc.createElement('div');
      popup.id = createDomId('ui-tip');
      popup.setAttribute('role', 'tooltip');
      popup.style.position = 'fixed';
      popup.style.zIndex = transientTooltipLayer;
      overlayHost(anchor).append(popup);
      stop = attachOverlayScope(anchor, popup);
      anchor.setAttribute(
        'aria-describedby',
        [anchor.getAttribute('aria-describedby'), popup.id].filter(Boolean).join(' '),
      );
      popup.onmouseenter = () => win.clearTimeout(hide);
      popup.onmouseleave = close;
    }
    popup.style.pointerEvents = settings.disableHoverableContent || settings.overflowOnly ? 'none' : 'auto';
    popup.className = ['app-tooltip-content', settings.contentClassName].filter(Boolean).join(' ');
    content(popup, value);
    position();
  }
  function enter(e: Event) {
    if (settings.disabled || !(e.target instanceof win.Element)) return;
    const target = settings.overflowOnly
      ? e.target.closest<HTMLElement>('[data-tooltip-overflow]')
      : ((region.firstElementChild as HTMLElement | null) ?? region);
    if (!target || !region.contains(target) || (settings.overflowOnly && !isContentClipped(target))) return;
    win.clearTimeout(hide);
    if (target === anchor && (popup || timer !== undefined)) {
      if (e.type === 'focusin' && !popup) {
        win.clearTimeout(timer);
        open();
      }
      return;
    }
    close();
    anchor = target;
    const delay = settings.delayScope?.delay(settings.delayDuration ?? 200) ?? settings.delayDuration ?? 200;
    if (e.type === 'focusin' || !delay) open();
    else timer = win.setTimeout(open, delay);
  }
  region.addEventListener('mouseover', enter, { signal });
  region.addEventListener('focusin', enter, { signal });
  region.addEventListener(
    'mouseout',
    (e) => {
      if (e.relatedTarget instanceof win.Node && anchor?.contains(e.relatedTarget)) return;
      if (!popup || settings.disableHoverableContent || settings.overflowOnly) close();
      else hide = win.setTimeout(close, 120);
    },
    { signal },
  );
  region.addEventListener('focusout', close, { signal });
  region.addEventListener('pointerdown', close, { signal });
  region.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') close();
    },
    { signal },
  );
  win.addEventListener('resize', close, { signal });
  win.addEventListener('scroll', close, { capture: true, signal });
  return {
    update(next: RichTooltipSettings) {
      settings = next;
      if (settings.disabled) close();
      else if (popup) open();
    },
    dispose() {
      close();
      events.abort();
    },
  };
}
export interface TooltipSettings extends RichTooltipSettings {
  trigger: SurfaceContent;
}
export function createTooltip(host: HTMLElement, initial: TooltipSettings) {
  return mountElement(
    host,
    'span',
    (root, s) => {
      root.style.display = 'contents';
      content(root, s.trigger);
      const view = attachRichTooltip(root, s);
      return {
        update(next: TooltipSettings) {
          content(root, next.trigger);
          view.update(next);
        },
        dispose: view.dispose,
      };
    },
    initial,
  );
}
