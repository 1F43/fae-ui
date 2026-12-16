/** Manages visibility for loaders. */

import { createTranslator } from '../localization/locale';
import { mountElement } from './control';

interface IndicatorSettings {
  label?: string;
  decorative?: boolean;
  className?: string;
  color?: string;
  duration?: number;
}

export interface LoaderSettings extends IndicatorSettings {
  dotSize?: number;
  dotColors?: readonly [first?: string, second?: string, third?: string];
}

export interface SpinnerSettings extends IndicatorSettings {
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
}

function unit(value: number | undefined, suffix: string) {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value + suffix : undefined;
}

export function spinnerStyle(settings: SpinnerSettings) {
  return {
    '--spinner-color': settings.color,
    '--spinner-track': settings.trackColor,
    '--spinner-size': unit(settings.size, 'px'),
    '--spinner-stroke': unit(settings.strokeWidth, 'px'),
    '--spinner-duration': unit(settings.duration, 'ms'),
  };
}

function slimStyle(settings: LoaderSettings) {
  const { color, dotColors } = settings;
  return {
    '--slim-loader-color': color,
    '--slim-loader-dot-size': unit(settings.dotSize, 'px'),
    '--slim-loader-duration': unit(settings.duration, 'ms'),
    '--slim-loader-dot-1-color': dotColors?.[0] || (color && 'var(--_loader-first)'),
    '--slim-loader-dot-2-color': dotColors?.[1] || (color && 'var(--_loader-middle)'),
    '--slim-loader-dot-3-color': dotColors?.[2] || (color && 'var(--_loader-last)'),
  };
}

function attachIndicator<T extends IndicatorSettings>(
  root: HTMLElement, initial: T, className: string, styles: (settings: T) => Record<string, string | undefined>,
) {
  function update(next: T) {
    root.className = [className, next.className].filter(Boolean).join(' ');
    if (next.decorative) {
      root.removeAttribute('role');
      root.removeAttribute('aria-label');
      root.setAttribute('aria-hidden', 'true');
    } else {
      root.removeAttribute('aria-hidden');
      root.setAttribute('role', 'status');
      root.setAttribute('aria-label', next.label || createTranslator(root.ownerDocument.documentElement.lang)('Loading'));
    }
    for (const [key, value] of Object.entries(styles(next))) root.style.setProperty(key, value ?? '');
  }
  update(initial);
  return { update, dispose() { root.replaceChildren(); } };
}

export function attachSlimLoader(root: HTMLElement, initial: LoaderSettings) {
  for (let i = 0; i < 3; i++) {
    const dot = root.ownerDocument.createElement('span');
    dot.className = 'slim-loader__dot';
    dot.setAttribute('aria-hidden', 'true');
    root.append(dot);
  }
  return attachIndicator(root, initial, 'slim-loader', slimStyle);
}

export const createSlimLoader = (host: HTMLElement, settings: LoaderSettings = {}) =>
  mountElement(host, 'span', attachSlimLoader, settings);

export const createSpinner = (host: HTMLElement, settings: SpinnerSettings = {}) =>
  mountElement(host, 'span', (root, initial) => attachIndicator(root, initial, 'ui-spinner', spinnerStyle), settings);
