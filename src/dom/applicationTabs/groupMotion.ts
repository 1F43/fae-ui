/** Manages visibility for application tab group motion. */

import { readSlideTiming } from '@fae-suite/core/motion';

export function createApplicationTabGroupMotion(frame: HTMLElement, viewport: HTMLElement) {
  const doc = frame.ownerDocument;
  const animations = new Set<Animation>();
  let layer: HTMLElement | undefined;

  function cancel() {
    for (const animation of animations) animation.cancel();
    animations.clear();
    layer?.remove();
    layer = undefined;
  }

  function begin(items: readonly HTMLElement[]) {
    if (!items.length || typeof frame.animate !== 'function') {
      cancel();
      return;
    }
    const { duration, easing } = readSlideTiming(frame);
    if (!duration) {
      cancel();
      return;
    }
    const visible = viewport.getBoundingClientRect();
    const oldRects = new Map(items.filter(node => viewport.contains(node)).map(node => [node, node.getBoundingClientRect()]));
    cancel();

    return (next: readonly HTMLElement[], fixed?: HTMLElement) => {
      const nextRects = new Map(next.filter(node => viewport.contains(node)).map(node => [node, node.getBoundingClientRect()]));
      function play(node: HTMLElement, keyframes: Keyframe[], done?: () => void, time = duration) {
        const animation = node.animate(keyframes, { duration: time, easing });
        animations.add(animation);
        animation.onfinish = () => {
          if (!animations.delete(animation)) return;
          done?.();
        };
      }

      for (const [node, rect] of nextRects) {
        if (node === fixed) continue;
        const previous = oldRects.get(node);
        if (!previous) play(node, [{ opacity: 0 }, { opacity: 1 }]);
        else {
          const x = previous.left - rect.left, y = previous.top - rect.top;
          if (Math.abs(x) > .5 || Math.abs(y) > .5)
            play(node, [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0, 0)' }]);
        }
      }

      const exiting = [...oldRects].filter(([node, rect]) => !nextRects.has(node) &&
        rect.right > visible.left && rect.left < visible.right && rect.bottom > visible.top && rect.top < visible.bottom);
      if (!exiting.length) return;
      const frameRect = frame.getBoundingClientRect();
      const overlay = doc.createElement('div');
      overlay.className = 'application-tab-control__leaving-group';
      overlay.inert = true;
      overlay.setAttribute('aria-hidden', 'true');
      Object.assign(overlay.style, {
        left: visible.left - frameRect.left + 'px', top: visible.top - frameRect.top + 'px',
        width: visible.width + 'px', height: visible.height + 'px',
      });
      layer = overlay;
      frame.append(overlay);
      for (const [node, rect] of exiting) {
        const ghost = node.cloneNode(true) as HTMLElement;
        ghost.removeAttribute('id');
        for (const child of ghost.querySelectorAll('[id]')) child.removeAttribute('id');
        Object.assign(ghost.style, {
          position: 'absolute', left: rect.left - visible.left + 'px', top: rect.top - visible.top + 'px',
          width: rect.width + 'px', height: rect.height + 'px',
        });
        overlay.append(ghost);
        play(ghost, [{ opacity: 1 }, { opacity: 0 }], () => {
          ghost.remove();
          if (!overlay.childElementCount) { overlay.remove(); if (layer === overlay) layer = undefined; }
        }, duration * .62);
      }
    };
  }
  return { begin, cancel };
}
