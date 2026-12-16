/** Provides hint for icons. */

import { statusIcon, type StatusTone } from './status';
export type HintTone = StatusTone;

const glyphs = { info: 'info', warning: 'triangle-alert', success: 'circle-check', error: 'circle-x' };

export function hintIcon(tone: HintTone) {
  const icon = statusIcon(tone);
  icon.attrs = {
    ...icon.attrs, className: 'lucide lucide-' + glyphs[tone],
  };
  return icon;
}
