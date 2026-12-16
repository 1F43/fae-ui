/** Mounts a group of buttons with shared layout and group accessibility. */

import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';
import { bindRovingButtons } from './rovingButtons';

export interface ButtonGroupSettings {
  content?: SurfaceContent;
  label?: string;
  orientation?: 'horizontal' | 'vertical';
  connected?: boolean;
  fill?: boolean;
  equalWidth?: boolean;
  keyboardNavigation?: boolean;
  className?: string;
}

export function createButtonGroup(host: HTMLElement, initial: ButtonGroupSettings) {
  return mountElement(host, 'div', (root, settings) => {
    root.setAttribute('role', 'group');
    const roving = bindRovingButtons(root, () => Array.from(root.querySelectorAll('button'))
      .filter(button => button.closest('.ui-button-group') === root));
    let observer: MutationObserver | undefined;
    function update(next: ButtonGroupSettings) {
      settings = next;
      root.className = ['ui-button-group', next.className].filter(Boolean).join(' ');
      root.dataset.orientation = next.orientation ?? 'horizontal';
      root.toggleAttribute('data-connected', !!next.connected);
      root.toggleAttribute('data-fill', !!next.fill);
      root.toggleAttribute('data-equal-width', !!next.equalWidth);
      if (next.label === undefined) root.removeAttribute('aria-label');
      else root.setAttribute('aria-label', next.label);
      content(root, next.content);
      roving.update(!!next.keyboardNavigation, next.orientation === 'vertical');
      if (next.keyboardNavigation && !observer) {
        const Observer = root.ownerDocument.defaultView?.MutationObserver;
        if (Observer) {
          observer = new Observer(() => roving.update(true, settings.orientation === 'vertical'));
          observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'aria-disabled', 'hidden'] });
        }
      } else if (!next.keyboardNavigation && observer) {
        observer.disconnect();
        observer = undefined;
      }
    }
    update(settings);
    return { update, dispose() { observer?.disconnect(); roving.dispose(); } };
  }, initial);
}
