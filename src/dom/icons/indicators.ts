/** Defines status and feedback icon shapes. */

import { shape } from '../iconTree';
import { statusIcon } from './status';

export const HelpIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    { viewBox: '0 0 24 24', fill: 'none', style: { width: size, height: size, display: 'block' } },
    shape('circle', { cx: '12', cy: '12', r: '9', stroke: 'currentColor', strokeWidth: '2', fill: 'none' }),
    shape('path', {
      d: 'M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3',
      stroke: 'currentColor',
      strokeWidth: '2',
      strokeLinecap: 'round',
    }),
    shape('circle', { cx: '12', cy: '17', r: '0.5', fill: 'currentColor' }),
  );

export const AlertIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: 'M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
    shape('path', {
      d: 'M14 21h-4M19 3v4M17 5h4',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
    }),
  );

export const InfoIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) => {
  const icon = statusIcon('info');
  icon.attrs = { ...icon.attrs, style: { width: size, height: size, display: 'block' } };
  return icon;
};

export const ClockIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('circle', { cx: '12', cy: '12', r: '9', stroke: 'currentColor', strokeWidth: '1.8' }),
    shape('path', {
      d: 'M12 7v5l3.5 2',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  );

export const WarningIcon = ({ size = 'var(--icon-size-status, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    { viewBox: '0 0 24 24', fill: 'none', style: { width: size, height: size, display: 'block' } },
    shape('path', {
      d: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z',
      stroke: 'currentColor',
      strokeWidth: '1.5',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
    shape('line', {
      x1: '12',
      y1: '9',
      x2: '12',
      y2: '13',
      stroke: 'currentColor',
      strokeWidth: '1.5',
      strokeLinecap: 'round',
    }),
    shape('circle', {
      cx: '12',
      cy: '17',
      r: '0.5',
      fill: 'currentColor',
      stroke: 'currentColor',
      strokeWidth: '1',
    }),
  );

export const RobotIcon = ({ size = 'var(--icon-size-feature, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      style: {
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
    },
    shape('rect', { x: '3', y: '11', width: '18', height: '10', rx: '2' }),
    shape('circle', { cx: '12', cy: '5', r: '2' }),
    shape('path', { d: 'M12 7v4' }),
    shape('line', { x1: '8', y1: '16', x2: '8', y2: '16' }),
    shape('line', { x1: '16', y1: '16', x2: '16', y2: '16' }),
  );
