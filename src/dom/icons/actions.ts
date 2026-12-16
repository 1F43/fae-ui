/** Defines view box, fill, and stroke used by icons actions. */

import { shape } from '../iconTree';

export const EditIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: 'M4 20h4l11-11-4-4L4 16v4z',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinejoin: 'round',
    }),
    shape('path', { d: 'M13.5 6.5l4 4', stroke: 'currentColor', strokeWidth: '1.8' }),
  );

export const PlusIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '2',
      strokeLinecap: 'round',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', { d: 'M12 5v14M5 12h14' }),
  );

export const PauseIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'currentColor',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('rect', { x: '6', y: '5', width: '4', height: '14', rx: '1' }),
    shape('rect', { x: '14', y: '5', width: '4', height: '14', rx: '1' }),
  );

export const PlayIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'currentColor',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', { d: 'M8 5.5v13a1 1 0 001.55.83l9.2-6.5a1 1 0 000-1.66l-9.2-6.5A1 1 0 008 5.5z' }),
  );

export const ResetIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      style: { width: size, height: size, display: 'block' },
      'aria-hidden': 'true',
    },
    shape('path', {
      d: 'M4 8V4m0 0h4M4 4l3.2 3.2A8 8 0 112.8 14',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
  );

export const CopyIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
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
    shape('rect', { x: '8', y: '8', width: '13', height: '13', rx: '2' }),
    shape('path', { d: 'M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3' }),
  );

export const FilterIcon = ({ size }: { size?: number | string }) => {
  const iconSize = size ?? 'var(--ui-filter-icon-size, var(--icon-size))';
  return shape(
    'svg',
    {
      'aria-hidden': 'true',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { width: iconSize, height: iconSize, display: 'block' },
    },
    shape('path', { d: 'M4 5h16l-6.5 7.2V18l-3 1.5v-7.3z' }),
  );
};

export const VisibilityIcon = ({ hidden = false, size = 'var(--icon-size, 1em)' }: { hidden?: boolean; size?: number | string }) =>
  shape(
    'svg',
    {
      'aria-hidden': 'true',
      style: { width: size, height: size, display: 'block' },
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '1.8',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    },
    shape('path', { d: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z' }),
    shape('circle', { cx: '12', cy: '12', r: '3' }),
    ...(hidden ? [shape('path', { d: 'M3 3l18 18' })] : []),
  );

export const ShowPasswordIcon = ({ size = 'var(--icon-size-large, 1em)' }: { size?: number | string }) =>
  VisibilityIcon({ size });

export const HidePasswordIcon = ({ size = 'var(--icon-size-large, 1em)' }: { size?: number | string }) =>
  VisibilityIcon({ size, hidden: true });

export const BinIcon = ({ size = 'var(--icon-size, 1em)' }: { size?: number | string }) =>
  shape(
    'svg',
    {
      viewBox: '0 0 408.483 408.483',
      fill: 'currentColor',
      style: { width: size, height: size, display: 'block' },
    },
    shape('path', {
      d: 'M87.748,388.784c0.461,11.01,9.521,19.699,20.539,19.699h191.911c11.018,0,20.078-8.689,20.539-19.699l13.705-289.316H74.043L87.748,388.784z M247.655,171.329c0-4.61,3.738-8.349,8.35-8.349h13.355c4.609,0,8.35,3.738,8.35,8.349v165.293c0,4.611-3.738,8.349-8.35,8.349h-13.355c-4.61,0-8.35-3.736-8.35-8.349V171.329z M189.216,171.329c0-4.61,3.738-8.349,8.349-8.349h13.355c4.609,0,8.349,3.738,8.349,8.349v165.293c0,4.611-3.737,8.349-8.349,8.349h-13.355c-4.61,0-8.349-3.736-8.349-8.349V171.329L189.216,171.329z M130.775,171.329c0-4.61,3.738-8.349,8.349-8.349h13.356c4.61,0,8.349,3.738,8.349,8.349v165.293c0,4.611-3.738,8.349-8.349,8.349h-13.356c-4.61,0-8.349-3.736-8.349-8.349V171.329z',
    }),
    shape('path', {
      d: 'M343.567,21.043h-88.535V4.305c0-2.377-1.927-4.305-4.305-4.305h-92.971c-2.377,0-4.304,1.928-4.304,4.305v16.737H64.916c-7.125,0-12.9,5.776-12.9,12.901V74.47h304.451V33.944C356.467,26.819,350.692,21.043,343.567,21.043z',
    }),
  );
