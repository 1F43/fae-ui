/** Provides utility for icons. */

import { shape, type IconTree } from '../iconTree';

type IconSize = { size?: number | string };

function svg(size: number | string, children: IconTree[], filled = false) {
  return shape('svg', {
    viewBox: '0 0 24 24', fill: filled ? 'currentColor' : 'none',
    ...(filled ? {} : { stroke: 'currentColor', strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round' }),
    'aria-hidden': 'true', style: { width: size, height: size, display: 'block' },
  }, ...children);
}

export const BellIcon = ({ size = 'var(--icon-size, 1em)' }: IconSize) => svg(size, [
  shape('path', { d: 'M12 2a6 6 0 0 0-6 6c0 5-1.5 7-3 9v1h18v-1c-1.5-2-3-4-3-9a6 6 0 0 0-6-6Zm-3 18a3 3 0 0 0 6 0Z' }),
], true);
export const ExternalLinkIcon = ({ size = 'var(--icon-size, 1em)' }: IconSize) => svg(size, [
  shape('path', { d: 'M15 3h6v6M10 14 21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5' }),
]);
export const CameraIcon = ({ size = 'var(--icon-size, 1em)' }: IconSize) => svg(size, [
  shape('path', { d: 'M4 8h3l1.5-2h7L17 8h3v10H4z' }), shape('circle', { cx: '12', cy: '13', r: '3' }),
]);
export const LinkIcon = ({ size = 'var(--icon-size, 1em)' }: IconSize) => svg(size, [
  shape('path', { d: 'M10 14a4 4 0 005.66 0l2.83-2.83a4 4 0 00-5.66-5.66L11.5 6.8M14 10a4 4 0 00-5.66 0l-2.83 2.83a4 4 0 005.66 5.66l1.33-1.29' }),
]);
export const LineIcon = ({ size = 'var(--icon-size, 1em)' }: IconSize) => svg(size, [
  shape('path', { d: 'M5 19 19 5' }),
  shape('circle', { cx: 4, cy: 20, r: 1.5 }), shape('circle', { cx: 20, cy: 4, r: 1.5 }),
]);
export const RectangleIcon = ({ size = 'var(--icon-size, 1em)' }: IconSize) => svg(size, [
  shape('rect', { x: 3, y: 5, width: 18, height: 14, rx: 1 }),
]);
export const EllipseIcon = ({ size = 'var(--icon-size, 1em)' }: IconSize) => svg(size, [
  shape('ellipse', { cx: 12, cy: 12, rx: 9, ry: 7 }),
]);
export const SearchIcon = ({ size = 'var(--icon-size, 1em)' }: IconSize) => svg(size, [
  shape('circle', { cx: 10, cy: 10, r: 6 }),
  shape('path', { d: 'm14.25 14.25 5.75 5.75' }),
]);
