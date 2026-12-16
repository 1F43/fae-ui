/** Creates and updates a separator using the requested orientation and visual settings. */

import { mountElement } from './control';

export interface SeparatorSettings {
  orientation?: 'horizontal' | 'vertical';
  decorative?: boolean;
  className?: string;
  label?: string;
}

export function updateSeparator(root: HTMLElement, settings: SeparatorSettings) {
  const { orientation = 'horizontal', decorative = false, className, label } = settings;
  root.className = className ? 'ui-separator ' + className : 'ui-separator';
  root.dataset.orientation = orientation;
  if (decorative) {
    root.setAttribute('aria-hidden', 'true');
    root.removeAttribute('role');
    root.removeAttribute('aria-orientation');
    root.removeAttribute('aria-label');
  } else {
    root.removeAttribute('aria-hidden');
    root.setAttribute('role', 'separator');
    root.setAttribute('aria-orientation', orientation);
    if (label) root.setAttribute('aria-label', label);
    else root.removeAttribute('aria-label');
  }
}

export function createSeparator(host: HTMLElement, initial: SeparatorSettings = {}) {
  return mountElement(host, 'span', (root, settings) => {
    const update = (next: SeparatorSettings) => updateSeparator(root, next);
    update(settings);
    return { update, dispose() {} };
  }, initial);
}
