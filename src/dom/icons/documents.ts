/** Provides documents for icons. */

import { shape } from '../iconTree';

function folder(size: number | string, open: boolean) {
  return shape('svg', {
    'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round',
    style: { width: size, height: size, display: 'block' },
  }, shape('path', { d: open
    ? 'M2 18V6a2 2 0 0 1 2-2h5l2 3h8a2 2 0 0 1 2 2M2 18l3-7h18l-3 8H3Z'
    : 'M2 17V6a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z' }));
}
export const FolderIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) => folder(size, false);
export const FolderOpenIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) => folder(size, true);

export const ExportIcon = ({ size = '1em' }: { size?: number | string } = {}) =>
  shape(
    'svg',
    {
      style: { width: size, height: size, verticalAlign: 'middle' },
      'aria-hidden': 'true',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '2',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    },
    shape('path', { d: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4' }),
    shape('polyline', { points: '17 8 12 3 7 8' }),
    shape('line', { x1: '12', y1: '3', x2: '12', y2: '15' }),
  );

export const ColumnsIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      'aria-hidden': 'true',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { width: size, height: size, display: 'block' },
    },
    shape('rect', { x: '3', y: '4', width: '18', height: '16', rx: '2' }),
    shape('path', { d: 'M9 4v16M15 4v16' }),
  );

export const DocumentIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      'aria-hidden': 'true',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { width: size, height: size, display: 'block' },
    },
    shape('rect', { x: '5', y: '3', width: '14', height: '18', rx: '3' }),
    shape('path', { d: 'M8.5 8h7M8.5 12h7M8.5 16H13' }),
  );

export const TableViewIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      'aria-hidden': 'true',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
      style: { width: size, height: size, display: 'block' },
    },
    shape('path', { d: 'M4 6h16M4 12h16M4 18h16' }),
  );

export const CalendarViewIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      'aria-hidden': 'true',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { width: size, height: size, display: 'block' },
    },
    shape('rect', { x: '3', y: '5', width: '18', height: '16', rx: '2' }),
    shape('path', { d: 'M8 3v4M16 3v4M3 10h18' }),
  );

export const ImportIcon = ({ size = '1em' }: { size?: number | string } = {}) =>
  shape(
    'svg',
    {
      style: { width: size, height: size, verticalAlign: 'middle' },
      'aria-hidden': 'true',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '2',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    },
    shape('path', { d: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4' }),
    shape('polyline', { points: '7 10 12 15 17 10' }),
    shape('line', { x1: '12', y1: '15', x2: '12', y2: '3' }),
  );
