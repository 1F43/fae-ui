/** Manages scroll updates for horizontal overflow scroller. */

import {
  bindHorizontalScroll,
  horizontalScrollEdges,
  createHorizontalScrollArrow,
  scrollHorizontalBy,
} from '@fae-suite/core/scroll';
import { ChevronLeftIcon, ChevronRightIcon } from './icons/navigation';
import { renderIcon } from './renderIcon';
import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';

export interface HorizontalOverflowSettings {
  content: SurfaceContent;
  leftAriaLabel?: string;
  rightAriaLabel?: string;
  scrollStep?: number;
  scrollBehavior?: ScrollBehavior;
}
export function createOverflowArrow(viewport: HTMLElement, side: 'left' | 'right', step?: number) {
  const arrow = createHorizontalScrollArrow(viewport, side, step);
  const icon = side === 'left' ? ChevronLeftIcon : ChevronRightIcon;
  arrow.replaceChildren(renderIcon(viewport.ownerDocument, icon({ size: 'var(--ui-chevron-size, var(--icon-size-small))' })));
  return arrow;
}

export function bindOverflow(
  frame: HTMLElement,
  viewport: HTMLElement,
  list: HTMLElement,
  change: (edges: ReturnType<typeof horizontalScrollEdges>) => void,
) {
  const paint = () => change(horizontalScrollEdges(viewport, frame)),
    stop = bindHorizontalScroll(viewport, frame, { contain: true, smooth: true });
  const Observer = frame.ownerDocument.defaultView?.ResizeObserver,
    observer = Observer && new Observer(paint);
  observer?.observe(viewport);
  observer?.observe(list);
  viewport.addEventListener('scroll', paint);
  paint();
  return () => {
    stop();
    observer?.disconnect();
    viewport.removeEventListener('scroll', paint);
  };
}
export function createHorizontalOverflowScroller(host: HTMLElement, initial: HorizontalOverflowSettings) {
  return mountElement(
    host,
    'div',
    (frame, s) => {
      const doc = frame.ownerDocument,
        viewport = doc.createElement('div'),
        list = doc.createElement('div');
      frame.className = 'ui-horizontal-overflow-scroller ui-horizontal-overflow-scroller--overlay-arrows';
      viewport.className = 'ui-horizontal-overflow-scroller__viewport ui-scroll-viewport';
      list.className = 'ui-horizontal-overflow-scroller__content';
      viewport.dataset.horizontalOverflowViewport = 'true';
      viewport.append(list);
      const left = createOverflowArrow(viewport, 'left'),
        right = createOverflowArrow(viewport, 'right');
      frame.append(left, viewport, right);
      function update(next: HorizontalOverflowSettings) {
        s = next;
        content(list, s.content);
        left.setAttribute('aria-label', s.leftAriaLabel ?? 'Scroll left');
        right.setAttribute('aria-label', s.rightAriaLabel ?? 'Scroll right');
      }
      left.onclick = () => scrollHorizontalBy(viewport, -(s.scrollStep ?? 120), s.scrollBehavior);
      right.onclick = () => scrollHorizontalBy(viewport, s.scrollStep ?? 120, s.scrollBehavior);
      update(s);
      const stop = bindOverflow(frame, viewport, list, (edges) => {
        left.hidden = !edges.canScrollLeft;
        right.hidden = !edges.canScrollRight;
      });
      return { update, dispose: stop };
    },
    initial,
  );
}
