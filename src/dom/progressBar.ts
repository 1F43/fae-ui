/** Provides effect for progress bar using max and value text. */

import { mountElement } from './control';

export interface ProgressBarSettings {
  label: string;
  value?: number;
  max?: number;
  valueText?: string;
  tone?: 'accent' | 'success' | 'warning' | 'error';
  stripes?: boolean;
  effect?: 'plain' | 'shimmer' | 'stripes';
  animate?: boolean;
  className?: string;
}

export function createProgressBar(host: HTMLElement, initial: ProgressBarSettings) {
  return mountElement(host, 'div', (track, settings) => {
    const fill = track.appendChild(track.ownerDocument.createElement('div'));
    fill.className = 'ui-progress-fill';
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-valuemin', '0');

    function update(next: ProgressBarSettings) {
      const max = next.max !== undefined && Number.isFinite(next.max) && next.max > 0 ? next.max : 1;
      const value = next.value !== undefined && Number.isFinite(next.value)
        ? Math.min(max, Math.max(0, next.value))
        : undefined;
      track.className = ['ui-progress-bar', next.className].filter(Boolean).join(' ');
      track.dataset.tone = next.tone ?? 'accent';
      track.toggleAttribute('data-indeterminate', value === undefined);
      const effect = next.effect ?? (next.stripes ? 'stripes' : 'plain');
      track.toggleAttribute('data-stripes', effect === 'stripes');
      track.toggleAttribute('data-shimmer', effect === 'shimmer' && value !== max);
      track.toggleAttribute('data-animated', next.animate !== false);
      track.setAttribute('aria-label', next.label);
      track.setAttribute('aria-valuemax', String(max));
      if (value === undefined) track.removeAttribute('aria-valuenow');
      else track.setAttribute('aria-valuenow', String(value));
      if (next.valueText === undefined) track.removeAttribute('aria-valuetext');
      else track.setAttribute('aria-valuetext', next.valueText);
      fill.style.setProperty('--progress-ratio', String((value ?? 0) / max));
    }

    update(settings);
    return { update, dispose() {} };
  }, initial);
}
