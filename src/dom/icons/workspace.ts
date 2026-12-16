/** Defines workspace and panel icon shapes. */

import { shape } from '../iconTree';

export const DockIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('rect', {
      x: '3.5',
      y: '4',
      width: '17',
      height: '16',
      rx: '1.5',
      stroke: 'currentColor',
      strokeWidth: '1.8',
    }),
    shape('path', {
      d: 'M15 4v16M17.5 8h.01',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
    }),
  );

export const WindowIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('rect', {
      x: '3.5',
      y: '4',
      width: '17',
      height: '16',
      rx: '1.5',
      stroke: 'currentColor',
      strokeWidth: '1.8',
    }),
    shape('path', {
      d: 'M3.5 8h17M7 6h.01M10 6h.01',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
    }),
  );

export const UserIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('circle', { cx: '12', cy: '7', r: '4', stroke: 'currentColor', strokeWidth: '1.8' }),
    shape('path', {
      d: 'M4 21v-2a4 4 0 014-4h8a4 4 0 014 4v2',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
    }),
  );

export const ConnectionsIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: 'M8 12h8M5 8v8M19 8v8',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
    }),
    shape('rect', {
      x: '2.5',
      y: '5',
      width: '5',
      height: '14',
      rx: '1.5',
      stroke: 'currentColor',
      strokeWidth: '1.8',
    }),
    shape('rect', {
      x: '16.5',
      y: '5',
      width: '5',
      height: '14',
      rx: '1.5',
      stroke: 'currentColor',
      strokeWidth: '1.8',
    }),
  );

export const ChartIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: 'M4 19V5M4 19h16M7 15l4-4 3 2 5-6',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  );

export const OrderBookIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: 'M5 5h14M5 9h9M5 13h14M5 17h7M5 21h14',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
    }),
  );

export const OrderIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3z',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinejoin: 'round',
    }),
    shape('path', { d: 'M9 8h6M9 12h6', stroke: 'currentColor', strokeWidth: '1.8', strokeLinecap: 'round' }),
  );

export const SettingsIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      'aria-hidden': 'true',
      viewBox: '0 0 24 24',
      fill: 'currentColor',
      style: { width: size, height: size, display: 'block', flexShrink: 0 },
    },
    shape('path', {
      d: 'M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
    }),
  );
