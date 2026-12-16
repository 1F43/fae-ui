/** Manages pointer movement and pointer gestures for application tab reorder. */

type Layout = 'scroll' | 'wrap' | 'stack';

export function bindApplicationTabReorder(
  strip: HTMLElement,
  viewport: HTMLElement,
  layout: () => Layout,
  move: (source: HTMLElement, target: HTMLElement) => void,
) {
  const doc = strip.ownerDocument;
  const win = doc.defaultView!;
  type Target = { element: HTMLElement; bounds: DOMRect };
  type Gesture = { id: number; source: HTMLElement; x: number; y: number; layout: Layout };
  type Drag = Gesture & { targets: Target[]; origin: Target; scroll: number; target?: HTMLElement };
  let gesture: Gesture | undefined;
  let drag: Drag | undefined;
  let frame = 0;
  let pointer: PointerEvent | undefined;
  let suppressClick = false;
  const shifted = new Set<HTMLElement>();

  function offset(node: HTMLElement, x: number, y: number) {
    node.style.setProperty('--tab-drag-x', x + 'px');
    node.style.setProperty('--tab-drag-y', y + 'px');
  }

  function clearOffset(node: HTMLElement) {
    node.style.removeProperty('--tab-drag-x');
    node.style.removeProperty('--tab-drag-y');
  }

  function down(event: PointerEvent) {
    if (!gesture) suppressClick = false;
    if (gesture || event.button !== 0 || event.isPrimary === false || !(event.target instanceof win.Element)) return;
    if (event.target.closest('button,input,textarea,select,a,[contenteditable]')) return;
    const source = event.target.closest<HTMLElement>('[data-tab-reorder]');
    if (!source || !strip.contains(source)) return;
    gesture = { id: event.pointerId, source, x: event.clientX, y: event.clientY, layout: layout() };
    doc.addEventListener('pointermove', track, { passive: false });
    doc.addEventListener('pointerup', finish);
    doc.addEventListener('pointercancel', cancel);
    win.addEventListener('blur', cancel);
  }

  function track(event: PointerEvent) {
    if (!gesture || event.pointerId !== gesture.id) return;
    if (!drag) {
      if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < 5) return;
      const targets = [...strip.querySelectorAll<HTMLElement>('[data-tab-reorder]')].map(element => ({
        element, bounds: element.getBoundingClientRect(),
      }));
      const origin = targets.find(item => item.element === gesture!.source);
      if (!origin) return cancel();
      drag = { ...gesture, targets, origin, scroll: viewport.scrollLeft };
      drag.source.setAttribute('data-tab-dragging', '');
      try { strip.setPointerCapture?.(event.pointerId); } catch {
        // The document listeners still track the drag.
      }
      suppressClick = true;
    }
    event.preventDefault();
    pointer = event;
    if (!frame) frame = win.requestAnimationFrame(paint);
  }

  function paint() {
    frame = 0;
    if (!drag || !pointer) return;
    const speed = preview(drag, pointer);
    if (speed && drag.layout === 'scroll') {
      const previous = viewport.scrollLeft;
      viewport.scrollLeft += speed;
      if (viewport.scrollLeft !== previous) frame = win.requestAnimationFrame(paint);
    }
  }

  function preview(state: Drag, event: PointerEvent) {
    const { origin, targets } = state;
    const bounds = viewport.getBoundingClientRect();
    const fromScroll = viewport.scrollLeft - state.scroll;
    const vertical = state.layout === 'stack';
    const wrapped = state.layout === 'wrap';
    const inside = event.clientX >= bounds.left && event.clientX <= bounds.right &&
      event.clientY >= bounds.top && event.clientY <= bounds.bottom;
    const limit = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));
    const x = vertical ? 0 : limit(event.clientX - state.x + fromScroll,
      bounds.left - origin.bounds.left + fromScroll, bounds.right - origin.bounds.right + fromScroll);
    const y = vertical || wrapped ? limit(event.clientY - state.y,
      bounds.top - origin.bounds.top, bounds.bottom - origin.bounds.bottom) : 0;
    const centerX = origin.bounds.left + origin.bounds.width / 2 + x - fromScroll;
    const centerY = origin.bounds.top + origin.bounds.height / 2 + y;
    let target: Target | undefined;
    let distance = Infinity;
    if (inside) for (const item of targets) {
      const center = item.bounds;
      const dx = centerX - (center.left + center.width / 2 - fromScroll);
      const dy = centerY - (center.top + center.height / 2);
      const delta = vertical ? Math.abs(dy) : wrapped ? Math.hypot(dx, dy * 2) : Math.abs(dx);
      if (delta < distance) { distance = delta; target = item; }
    }
    const next = target !== origin ? target?.element : undefined;
    if (state.target !== next) {
      state.target?.removeAttribute('data-drop-target');
      state.target = next;
      next?.setAttribute('data-drop-target', '');
      for (const node of shifted) clearOffset(node);
      shifted.clear();
      if (target && next && (!wrapped || Math.abs(target.bounds.top - origin.bounds.top) < 1) &&
        origin.element.dataset.tabGroup === next.dataset.tabGroup) {
        const first = targets.indexOf(origin), last = targets.indexOf(target);
        const neighbor = targets[first + Math.sign(last - first)];
        const advance = vertical ? neighbor.bounds.top - origin.bounds.top : neighbor.bounds.left - origin.bounds.left;
        for (const item of targets.slice(Math.min(first, last), Math.max(first, last) + 1)) {
          if (item === origin || item.element.dataset.tabGroup !== next.dataset.tabGroup) continue;
          offset(item.element, vertical ? 0 : -advance, vertical ? -advance : 0);
          shifted.add(item.element);
        }
      }
    }
    offset(state.source, x, y);
    if (!inside) return 0;
    const left = event.clientX - bounds.left, right = bounds.right - event.clientX;
    const edge = 24;
    return left < edge ? (left - edge) / 2 : right < edge ? (edge - right) / 2 : 0;
  }

  function finish(event: PointerEvent) {
    if (event.pointerId !== gesture?.id) return;
    const completed = drag;
    if (completed) preview(completed, event);
    cancel();
    if (completed?.target) move(completed.source, completed.target);
  }

  function cancel() {
    if (frame) win.cancelAnimationFrame(frame);
    frame = 0;
    const id = gesture?.id;
    if (drag) {
      drag.source.removeAttribute('data-tab-dragging');
      drag.target?.removeAttribute('data-drop-target');
      clearOffset(drag.source);
    }
    for (const node of shifted) clearOffset(node);
    shifted.clear();
    drag = pointer = gesture = undefined;
    if (id !== undefined && strip.hasPointerCapture?.(id)) strip.releasePointerCapture(id);
    doc.removeEventListener('pointermove', track);
    doc.removeEventListener('pointerup', finish);
    doc.removeEventListener('pointercancel', cancel);
    win.removeEventListener('blur', cancel);
  }

  function click(event: MouseEvent) {
    if (!suppressClick || !event.detail) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }
  function preventNativeDrag(event: DragEvent) {
    if (event.target instanceof win.Element && event.target.closest('[role="tab"]')) event.preventDefault();
  }

  strip.addEventListener('pointerdown', down);
  strip.addEventListener('click', click, true);
  strip.addEventListener('dragstart', preventNativeDrag);
  strip.addEventListener('lostpointercapture', cancel);
  return {
    validate() {
      if (gesture && (!strip.contains(gesture.source) || !gesture.source.hasAttribute('data-tab-reorder') ||
        gesture.layout !== layout() || drag?.targets.some(item => !strip.contains(item.element)))) cancel();
    },
    dispose() {
      cancel();
      strip.removeEventListener('pointerdown', down);
      strip.removeEventListener('click', click, true);
      strip.removeEventListener('dragstart', preventNativeDrag);
      strip.removeEventListener('lostpointercapture', cancel);
    },
  };
}
