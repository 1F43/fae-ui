/** Manages visibility for surfaces. */

import { hintIcon } from './icons/hint';
import { renderIcon } from './renderIcon';
import { mountElement } from './control';
export type SurfaceContent = string | Node;
export function content(host: HTMLElement, value?: SurfaceContent) {
  if (typeof value === 'string') {
    if (host.textContent !== value || host.childElementCount) host.textContent = value;
  } else if (value) {
    if (host.firstChild !== value) host.replaceChildren(value);
  } else if (host.firstChild) host.replaceChildren();
}
export interface HintSettings {
  content: SurfaceContent;
  tone?: 'info' | 'warning' | 'success' | 'error';
  className?: string;
  icon?: Node;
  announce?: boolean;
}
export function attachHintMessage(root: HTMLElement, initial: HintSettings) {
  const doc = root.ownerDocument,
    icon = doc.createElement('span'),
    body = doc.createElement('div');
  icon.className = 'app-hint-message__icon';
  icon.setAttribute('aria-hidden', 'true');
  body.className = 'app-hint-message__content';
  root.append(icon, body);
  let displayedTone: HintSettings['tone'];
  function update(next: HintSettings) {
    const tone = next.tone ?? 'info';
    root.className = [
      'app-hint-message',
      'app-hint-message--' + tone,
      next.className,
    ]
      .filter(Boolean)
      .join(' ');
    if (next.announce === false) root.removeAttribute('role');
    else root.setAttribute('role', tone === 'error' || tone === 'warning' ? 'alert' : 'status');
    if (next.icon) {
      content(icon, next.icon);
      displayedTone = undefined;
    } else if (tone !== displayedTone) {
      content(icon, renderIcon(doc, hintIcon(tone)));
      displayedTone = tone;
    }
    content(body, next.content);
  }
  update(initial);
  return {
    update,
    dispose() {
      root.replaceChildren();
    },
  };
}
export const createHintMessage = (host: HTMLElement, s: HintSettings) =>
  mountElement(host, 'div', attachHintMessage, s);
export function createPanelHintMessage(host: HTMLElement, initial: HintSettings) {
  return mountElement(
    host,
    'div',
    (root, s) => {
      root.className = 'app-panel-hint';
      return createHintMessage(root, s);
    },
    initial,
  );
}
export interface HoverCardSettings {
  trigger: SurfaceContent;
  content: SurfaceContent;
  align?: 'start' | 'center' | 'end';
  className?: string;
}
export function attachHoverCard(root: HTMLElement, initial: HoverCardSettings) {
  const doc = root.ownerDocument,
    button = doc.createElement('div'),
    body = doc.createElement('div');
  button.className = 'ui-hover-card-trigger';
  body.setAttribute('role', 'tooltip');
  root.append(button, body);
  function update(next: HoverCardSettings) {
    root.className = ('ui-hover-card ' + (next.className ?? '')).trim();
    body.className = 'ui-hover-card-content is-' + (next.align ?? 'start');
    content(button, next.trigger);
    content(body, next.content);
  }
  update(initial);
  return {
    update,
    dispose() {
      root.replaceChildren();
    },
  };
}
export const createHoverCard = (host: HTMLElement, s: HoverCardSettings) =>
  mountElement(host, 'div', attachHoverCard, s);
