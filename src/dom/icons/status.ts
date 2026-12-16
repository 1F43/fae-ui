/** Provides status for icons. */

import { shape } from '../iconTree';
export type StatusTone = 'info' | 'success' | 'warning' | 'error';

const paths = {
  info: 'M12 11v6',
  success: 'm8 12 2.7 2.7L16.5 9',
  warning: 'M12 9v5',
  error: 'm9 9 6 6m0-6-6 6',
};

export function statusIcon(tone: StatusTone) {
  const outline = tone === 'warning' ? shape('path', { d: 'M12 3 2.7 20h18.6L12 3Z' })
    : tone === 'error' ? shape('path', { d: 'm8 3-5 5v8l5 5h8l5-5V8l-5-5H8Z' })
    : shape('circle', { cx: '12', cy: '12', r: '9' });
  const parts = [outline, shape('path', { d: paths[tone] })];
  const dot = tone === 'info' ? 7 : tone === 'warning' ? 18 : undefined;
  if (dot !== undefined) {
    parts.push(shape('circle', { cx: 12, cy: dot, r: 1.25, fill: 'currentColor', stroke: 'none' }));
  }
  return shape('svg', {
    viewBox: '0 0 24 24', 'aria-hidden': 'true',
    fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
  }, ...parts);
}
