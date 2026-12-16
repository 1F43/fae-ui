/** Opens an overlay anchored to a trigger and keeps its position current. */

import { trackPopupPosition } from './popupPosition';
import { themePixels } from '@fae-suite/core';
import { attachOverlayScope, overlayHost } from '@fae-suite/core/overlay';
import { placeAnchoredMenu, popupSize, type MenuSide, type MenuAlignment } from './contextMenuPlacement';
import { transientOverlayLayer } from './overlayLayers';

export interface PopupPlacement {
  anchorRect?: () => DOMRect;
  side?: MenuSide;
  align?: MenuAlignment;
  offset?: number;
  matchWidth?: boolean;
}

export function showAnchoredPopup(
  anchor: HTMLElement,
  popup: HTMLElement,
  options: () => PopupPlacement & { inline?: boolean },
) {
  popup.style.zIndex = transientOverlayLayer;
  if (!options().inline) overlayHost(anchor).append(popup);
  const scope = options().inline ? undefined : attachOverlayScope(anchor, popup);
  const placement = attachPopupPosition(anchor, popup, options);
  return { position: placement.position, dispose() {
    placement.dispose();
    scope?.();
    popup.remove();
  } };
}

export function attachPopupPosition(anchor: HTMLElement, popup: HTMLElement, options: () => PopupPlacement) {
  const win = anchor.ownerDocument.defaultView!;
  let savedMinimum: string | undefined;

  function position() {
    const { side, align, offset, matchWidth, anchorRect } = options();
    const box = anchorRect?.() ?? anchor.getBoundingClientRect();
    const style = win.getComputedStyle(popup);
    const inset = themePixels(style, '--overlay-edge-gap', 8);
    if (matchWidth) {
      savedMinimum ??= popup.style.minWidth;
      popup.style.minWidth = Math.min(box.width, win.innerWidth - 2 * inset) + 'px';
    } else if (savedMinimum !== undefined) {
      popup.style.minWidth = savedMinimum;
      savedMinimum = undefined;
    }
    const gap = offset ?? themePixels(style, '--ui-popup-gap', 0);
    const placed = placeAnchoredMenu(box, popupSize(popup), win, side ?? 'bottom',
      gap, win.getComputedStyle(anchor).direction === 'rtl', align, undefined, inset);
    popup.dataset.side = placed.side;
    popup.style.left = placed.x + 'px';
    popup.style.top = placed.y + 'px';
  }
  const tracker = trackPopupPosition(anchor, popup, position);
  position();
  return { position, dispose() {
    tracker.dispose();
    if (savedMinimum !== undefined) popup.style.minWidth = savedMinimum;
  } };
}
