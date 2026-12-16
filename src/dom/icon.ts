/** Resolves named icon shapes and mounts their SVG representation in the browser. */

import * as icons from './iconShapes';
import { renderIcon } from './renderIcon';
import { mountElement } from './control';
export type IconName = keyof typeof icons;
export const iconNames = Object.keys(icons) as IconName[];
export interface IconSettings {
  name: IconName;
  size?: number;
  direction?: 'left' | 'right';
  hidden?: boolean;
  label?: string;
}
export function createIcon(host: HTMLElement, initial: IconSettings) {
  return mountElement(
    host,
    'span',
    (root, settings) => {
      function update(next: IconSettings) {
        const image = renderIcon(
          root.ownerDocument,
          icons[next.name]({ size: next.size, hidden: next.hidden, direction: next.direction ?? 'right' }),
        );
        if (next.label) {
          image.setAttribute('role', 'img');
          image.removeAttribute('aria-hidden');
          image.setAttribute('aria-label', next.label);
        } else image.setAttribute('aria-hidden', 'true');
        root.replaceChildren(image);
      }
      update(settings);
      return {
        update,
        dispose() {
          root.replaceChildren();
        },
      };
    },
    initial,
  );
}
