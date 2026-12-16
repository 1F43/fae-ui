/** Defines stacking positions so transient overlays appear above their backdrops. */

const MODAL_LAYER_BASE = 1_000_000;

const modalLayer = Symbol('modalLayer');
type ModalLayerOwner = Document & { [modalLayer]?: number };

export const TRANSIENT_OVERLAY_BACKDROP_Z_INDEX = 2_000_000;
export const TRANSIENT_OVERLAY_Z_INDEX = 2_000_001;

export const transientOverlayLayer = `var(--z-app-popover, ${TRANSIENT_OVERLAY_Z_INDEX})`;
export const transientBackdropLayer = `var(--z-app-popover-backdrop, calc(${transientOverlayLayer} - 1))`;
export const transientTooltipLayer = `var(--ui-tooltip-z-index, calc(${transientOverlayLayer} + 1))`;

export function allocateModalLayer(owner: Document = document): number {
  const target: ModalLayerOwner = owner;
  return target[modalLayer] = (target[modalLayer] ?? MODAL_LAYER_BASE) + 10;
}
