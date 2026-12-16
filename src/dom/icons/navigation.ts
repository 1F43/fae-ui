/** Defines navigation and directional icon shapes. */

import { actionIconPaths } from '@fae-suite/core/icons';
import { shape, fragment } from '../iconTree';

export const CloseIcon = ({ size = 'var(--icon-size-xl, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    { viewBox: '0 0 24 24', fill: 'none', style: { width: size, height: size, display: 'block' }, 'aria-hidden': 'true' },
    shape('path', { d: actionIconPaths.close, stroke: 'currentColor', strokeWidth: '2', strokeLinecap: 'round' }),
  );

export const ChevronLeftIcon = ({ size = 'var(--icon-size-small, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: actionIconPaths.left,
      stroke: 'currentColor',
      strokeWidth: '2',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  );

export const ChevronRightIcon = ({ size = 'var(--icon-size-small, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: actionIconPaths.right,
      stroke: 'currentColor',
      strokeWidth: '2',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  );

export const ChevronUpIcon = ({ size = 'var(--icon-size-small, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: 'm6 15 6-6 6 6',
      stroke: 'currentColor',
      strokeWidth: '2',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  );

export const chevronDownPath = 'm6 9 6 6 6-6';

export const ChevronDownIcon = ({ size = 'var(--icon-size-small, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: chevronDownPath,
      stroke: 'currentColor',
      strokeWidth: '2',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  );

export const LogoutIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: 'M10 5H5v14h5M13 8l4 4-4 4M8 12h9',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  );

export const ArrowToEdgeIcon = ({ direction, size = 'var(--icon-size, 1em)' }: { direction: 'left' | 'right'; size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    direction === 'left'
      ? shape(
          fragment,
          null,
          shape('path', {
            d: 'M19 12H6M11 7l-5 5 5 5M4 5v14',
            stroke: 'currentColor',
            strokeWidth: '1.8',
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          }),
        )
      : shape(
          fragment,
          null,
          shape('path', {
            d: 'M5 12h13M13 7l5 5-5 5M20 5v14',
            stroke: 'currentColor',
            strokeWidth: '1.8',
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          }),
        ),
  );

export const MoveIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: 'M12 3v18M3 12h18M12 3l-3 3m3-3l3 3M21 12l-3-3m3 3l-3 3M12 21l-3-3m3 3l3-3M3 12l3-3m-3 3l3 3',
      stroke: 'currentColor',
      strokeWidth: '1.6',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  );
