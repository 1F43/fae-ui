/** Provides animations for navigation menu motion. */

import { readSlideTiming } from '@fae-suite/core/motion';

export function createNavigationMenuMotion(viewport: HTMLElement) {
  const view = viewport.ownerDocument.defaultView!;
  const animations = new Map<HTMLElement, Animation>();
  let active: HTMLElement | undefined;

  function cancel() {
    for (const [panel, animation] of animations) {
      animation.cancel();
      panel.hidden = panel !== active;
    }
    animations.clear();
  }

  function transition(next?: HTMLElement, direction = 1) {
    const previous = active;
    const exitingPosition = previous && animations.has(previous) ? view.getComputedStyle(previous).translate : undefined;
    const enteringPosition = next && animations.has(next) ? view.getComputedStyle(next).translate : undefined;
    cancel();
    active = next;
    if (previous) previous.inert = true;
    if (next) {
      next.inert = false;
      next.hidden = false;
    }
    const timing = readSlideTiming(viewport, '--navigation-menu-motion-duration');
    if (!timing.duration || typeof viewport.animate !== 'function') {
      if (previous) previous.hidden = true;
      return;
    }

    function play(panel: HTMLElement, frames: Keyframe[], exiting = false) {
      const animation = panel.animate(frames, timing);
      animations.set(panel, animation);
      animation.onfinish = () => {
        if (animations.get(panel) !== animation) return;
        animations.delete(panel);
        if (exiting) panel.hidden = true;
      };
    }

    if (previous && next) {
      const travel = Math.max(previous.offsetWidth, next.offsetWidth);
      play(previous, [{ translate: exitingPosition ?? '0' }, { translate: `${-direction * travel}px` }], true);
      play(next, [{ translate: enteringPosition ?? `${direction * travel}px` }, { translate: '0' }]);
    } else if (previous) {
      play(previous, [{ scale: '1', opacity: 1 }, { scale: '.97', opacity: 0 }], true);
    }
  }

  function reset() {
    cancel();
    if (active) active.hidden = true;
    active = undefined;
  }
  return { transition, reset };
}
