/** Applies surface elevation settings to mounted controls and overlays. */

export type SurfaceElevation = 'flat' | 'raised' | 'floating';

export function setSurfaceElevation(surface: HTMLElement, elevation?: SurfaceElevation) {
  surface.classList.toggle('ui-surface-elevation', elevation !== undefined);
  surface.dataset.elevation = elevation ?? 'floating';
}
