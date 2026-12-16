/** Manages pointer gestures and pointer movement for sheet. */

import type { SheetOptions } from './settings';
import { createTranslator, type Translator } from '../../localization/locale';

type Direction = 'top' | 'right' | 'bottom' | 'left' | 'horizontal' | 'vertical';
const english = createTranslator();

export function bindSheet(panel: HTMLDialogElement, close: () => void) {
  const doc = panel.ownerDocument;
  const win = doc.defaultView!;
  const region = doc.createElement('div');
  const handle = doc.createElement('button');
  const events = new win.AbortController();
  const listen = { signal: events.signal };
  region.className = 'ui-sheet__handle-region';
  handle.className = 'ui-sheet__handle';
  handle.type = 'button';
  region.append(handle);
  let options: SheetOptions | undefined;
  let index = 0;
  let swiped = false;
  let position: string;
  let direction: Direction;
  let points: Array<number | `${number}%`> = [];
  let drag: { pointer: number; x: number; y: number; delta: number } | undefined;

  function physical(pos: string) {
    const rtl = win.getComputedStyle(panel).direction === 'rtl';
    if (pos === 'start') return rtl ? 'right' : 'left';
    if (pos === 'end') return rtl ? 'left' : 'right';
    return pos;
  }
  function paint() {
    const value = points[options?.snapIndex ?? index];
    if (value === undefined) panel.style.removeProperty('--ui-sheet-extent');
    else panel.style.setProperty('--ui-sheet-extent', typeof value === 'number' ? value + 'px' : value);
    handle.disabled = points.length < 2 && (options?.preventDismissal === true || options?.swipeToClose === false);
  }
  function request(next: number) {
    if (!options) return;
    if (next < 0) {
      if (!options.preventDismissal && options.swipeToClose !== false) close();
      return;
    }
    if (next >= points.length || next === (options.snapIndex ?? index)) return;
    if (options.snapIndex === undefined) index = next;
    options.onSnapChange?.(next);
    paint();
  }
  function delta(x: number, y: number) {
    if (direction === 'left') return -x;
    if (direction === 'right') return x;
    if (direction === 'top') return -y;
    if (direction === 'bottom') return y;
    return direction === 'horizontal' ? x * (position === 'left' ? -1 : 1) :
      y * (position === 'top' ? -1 : 1);
  }
  function resetDrag() {
    panel.removeAttribute('data-dragging');
    panel.style.removeProperty('--ui-sheet-drag-x');
    panel.style.removeProperty('--ui-sheet-drag-y');
    drag = undefined;
  }
  handle.addEventListener('pointerdown', event => {
    if (event.button !== 0 || handle.disabled) return;
    swiped = false;
    drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, delta: 0 };
    handle.setPointerCapture?.(event.pointerId);
  }, listen);
  handle.addEventListener('pointermove', event => {
    if (drag?.pointer !== event.pointerId) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    drag.delta = delta(x, y);
    if (Math.abs(drag.delta) < 4 && !panel.hasAttribute('data-dragging')) return;
    if (!swiped) {
      swiped = true;
      panel.dataset.dragging = '';
      for (const animation of panel.getAnimations?.() ?? []) {
        if ('animationName' in animation && (animation.animationName === 'ui-sheet-enter' ||
          animation.animationName === 'ui-dialog-enter')) animation.finish();
      }
    }
    const horizontal = ['left', 'right', 'horizontal'].includes(direction);
    panel.style.setProperty('--ui-sheet-drag-x', (horizontal ? x : 0) + 'px');
    panel.style.setProperty('--ui-sheet-drag-y', (horizontal ? 0 : y) + 'px');
  }, listen);
  handle.addEventListener('pointerup', event => {
    if (drag?.pointer !== event.pointerId) return;
    const amount = drag.delta;
    resetDrag();
    if (Math.abs(amount) >= 36) request((options?.snapIndex ?? index) + (amount > 0 ? -1 : 1));
  }, listen);
  handle.addEventListener('pointercancel', resetDrag, listen);
  handle.addEventListener('lostpointercapture', resetDrag, listen);
  handle.addEventListener('click', event => {
    if (event.detail !== 0 && swiped) return;
    const current = options?.snapIndex ?? index;
    if (points.length < 2) request(-1);
    else request(current >= points.length - 1 ? 0 : current + 1);
  }, listen);
  handle.addEventListener('keydown', event => {
    const offset = event.key === 'ArrowUp' || event.key === 'ArrowRight' ? 1 :
      event.key === 'ArrowDown' || event.key === 'ArrowLeft' ? -1 : 0;
    if (!offset) return;
    event.preventDefault();
    request((options?.snapIndex ?? index) + offset);
  }, listen);

  return {
    update(next?: SheetOptions, t: Translator = english) {
      if (!next) {
        region.remove();
        panel.removeAttribute('data-sheet');
        panel.style.removeProperty('--ui-sheet-extent');
        options = undefined;
        return;
      }
      if (!options) index = next.defaultSnapIndex ?? 0;
      options = next;
      points = (next.snapPoints ?? []).filter(point => {
        const value = typeof point === 'number' ? point : parseFloat(point);
        return Number.isFinite(value) && value > 0;
      });
      index = Math.min(Math.max(index, 0), Math.max(points.length - 1, 0));
      position = physical(next.position ?? 'bottom');
      direction = physical(next.swipeDirection ?? (position === 'center' ? 'vertical' : position)) as Direction;
      panel.dataset.sheet = position;
      if (region.parentNode !== panel) panel.prepend(region);
      handle.setAttribute('aria-label', t(points.length > 1 ? 'Resize sheet' : 'Close'));
      region.hidden = next.swipeToClose === false && points.length < 2 ||
        next.preventDismissal === true && points.length < 2;
      paint();
    },
    dispose() { events.abort(); resetDrag(); region.remove(); },
  };
}
