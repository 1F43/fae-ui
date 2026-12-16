/** Provides action and actionable for card. */

import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';
import { setSurfaceElevation, type SurfaceElevation } from './surfaceElevation';

export interface CardSettings {
  content?: SurfaceContent;
  elevation?: SurfaceElevation;
  interactive?: boolean;
  selected?: boolean;
  disabled?: boolean;
  label?: string;
  href?: string;
  onActivate?(event: MouseEvent): void;
  className?: string;
}

export function createCard(host: HTMLElement, initial: CardSettings) {
  return mountElement(host, 'article', (root, settings) => {
    const doc = root.ownerDocument;
    const body = root.appendChild(doc.createElement('div'));
    body.className = 'ui-card-content';
    let action: HTMLButtonElement | HTMLAnchorElement | undefined;

    function update(next: CardSettings) {
      root.className = ['ui-card', next.className].filter(Boolean).join(' ');
      setSurfaceElevation(root, next.elevation);
      root.toggleAttribute('data-selected', !!next.selected);
      content(body, next.content);
      const actionable = Boolean(next.href || next.onActivate);
      root.toggleAttribute('data-interactive', (next.interactive || actionable) && !next.disabled);
      if (!actionable) {
        action?.remove();
        action = undefined;
        return;
      }
      const tag = next.href ? 'a' : 'button';
      if (action?.localName !== tag) {
        action?.remove();
        action = root.appendChild(doc.createElement(tag));
        action.className = 'ui-card-action';
      }
      action.setAttribute('aria-label', next.label ?? body.textContent?.trim() ?? '');
      if (action instanceof doc.defaultView!.HTMLButtonElement) {
        action.type = 'button';
        action.disabled = !!next.disabled;
        if (next.selected === undefined) action.removeAttribute('aria-pressed');
        else action.setAttribute('aria-pressed', String(next.selected));
      } else {
        if (!next.disabled && next.href) action.href = next.href;
        else action.removeAttribute('href');
        if (next.disabled) action.setAttribute('aria-disabled', 'true');
        else action.removeAttribute('aria-disabled');
      }
      action.onclick = next.disabled ? null : next.onActivate ?? null;
    }

    update(settings);
    return { update, dispose() {} };
  }, initial);
}
