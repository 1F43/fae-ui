/** Provides viewport, detach scroll, and visibility for scroll area. */

import { attachScrollArea, type ScrollAreaOptions, type ScrollAreaVisibility } from '@fae-suite/core/scroll';
import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';

export { attachScrollArea, type ScrollAreaVisibility };

export interface ScrollAreaSettings {
  content: SurfaceContent;
  axis?: ScrollAreaOptions['axis'];
  visibility?: ScrollAreaVisibility;
  viewportClassName?: string;
}
export function createScrollArea(host: HTMLElement, initial: ScrollAreaSettings) {
  return mountElement(
    host,
    'div',
    (frame, s) => {
      frame.className = 'ui-scroll-area ui-scroll-container ui-scroll-frame';
      const viewport = frame.ownerDocument.createElement('div');
      frame.append(viewport);
      let detachScroll: (() => void) | undefined;
      let axis: ScrollAreaSettings['axis'];
      let visibility: ScrollAreaVisibility | undefined;
      function update(next: ScrollAreaSettings) {
        const nextAxis = next.axis ?? 'y';
        const nextVisibility = next.visibility ?? 'auto';
        viewport.className = ['ui-managed-viewport', 'ui-scroll-viewport', next.viewportClassName]
          .filter(Boolean)
          .join(' ');
        viewport.dataset.axis = nextAxis;
        content(viewport, next.content);
        if (axis !== nextAxis || visibility !== nextVisibility) {
          detachScroll?.();
          axis = nextAxis;
          visibility = nextVisibility;
          detachScroll = attachScrollArea(frame, viewport, { axis, visibility, observeContent: true });
        }
      }
      update(s);
      return {
        update,
        dispose() {
          detachScroll?.();
        },
      };
    },
    initial,
  );
}
