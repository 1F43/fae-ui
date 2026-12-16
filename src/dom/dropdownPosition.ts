/** Mounts a dropdown and positions it relative to the trigger and viewport. */

import { themePixels } from '@fae-suite/core';
import { attachOverlayScope, getViewportClampedDropdownPosition, overlayHost } from '@fae-suite/core/overlay';
import { trackPopupPosition } from './popupPosition';

export { getViewportClampedDropdownPosition, type DropdownPosition } from '@fae-suite/core/overlay';

export function mountDropdown(anchor: HTMLElement, popup: HTMLElement, position: () => void, backdrop?: HTMLElement) {
  const host = overlayHost(anchor);
  if (backdrop) host.append(backdrop);
  host.append(popup);
  const detach = attachOverlayScope(anchor, popup);
  const detachBackdrop = backdrop && attachOverlayScope(anchor, backdrop);
  const tracker = trackPopupPosition(anchor, popup, position);
  return {
    signal: tracker.signal,
    observe: tracker.observe,
    dispose() {
      tracker.dispose();
      detach();
      detachBackdrop?.();
      popup.remove();
      backdrop?.remove();
    },
  };
}

interface DropdownSize {
  width: number;
  minWidth?: number;
  maxHeight?: number;
  estimatedHeight: number;
  topOffset: number;
}

export function positionDropdown(popup: HTMLElement, rect: DOMRect, style: CSSStyleDeclaration, size: DropdownSize) {
  const position = getViewportClampedDropdownPosition(rect, size.width, {
    viewport: popup.ownerDocument.defaultView,
    minWidth: size.minWidth,
    estimatedHeight: size.estimatedHeight,
    topOffset: size.topOffset,
    horizontalGap: themePixels(style, '--overlay-edge-gap', 8),
  });
  popup.dataset.side = position.top < rect.top ? 'top' : 'bottom';
  const maxHeight = Math.min(size.maxHeight ?? Infinity, position.maxHeight);
  Object.assign(popup.style, {
    left: position.left + 'px',
    top: position.top + 'px',
    width: position.width + 'px',
    maxHeight: maxHeight + 'px',
  });
}
