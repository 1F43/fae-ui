/** Mounts link content and applies navigation and accessibility settings to its anchor. */

import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';

export interface LinkSettings {
  href?: string;
  label: SurfaceContent;
  ariaLabel?: string;
  target?: string;
  rel?: string;
  download?: string | boolean;
  hrefLang?: string;
  ping?: string;
  referrerPolicy?: HTMLAnchorElement['referrerPolicy'];
  variant?: 'accent' | 'quiet';
  underline?: 'always' | 'hover' | 'none';
  current?: 'page' | 'step' | 'location' | 'date' | 'time' | boolean;
  disabled?: boolean;
  className?: string;
  onPress?(event: MouseEvent): void;
}

export function attachLink(link: HTMLAnchorElement, initial: LinkSettings) {
  let settings = initial;
  link.onclick = event => {
    if (settings.disabled) event.preventDefault();
    else settings.onPress?.(event);
  };
  function update(next: LinkSettings) {
    settings = next;
    link.className = ['ui-link', next.className].filter(Boolean).join(' ');
    link.dataset.variant = next.variant ?? 'accent';
    link.dataset.underline = next.underline ?? 'always';
    content(link, next.label);
    for (const [name, value] of Object.entries({
      href: next.disabled ? undefined : next.href,
      role: next.href === undefined || next.disabled ? 'link' : undefined,
      tabindex: !next.disabled && next.href === undefined && next.onPress ? '0' : undefined,
      target: next.target, rel: next.rel, hreflang: next.hrefLang, ping: next.ping,
      referrerpolicy: next.referrerPolicy,
      download: next.download === true ? '' : next.download || undefined,
      'aria-label': next.ariaLabel, 'aria-disabled': next.disabled ? 'true' : undefined,
      'aria-current': next.current ? String(next.current) : undefined,
    })) {
      if (value === undefined) link.removeAttribute(name);
      else link.setAttribute(name, value);
    }
  }
  link.onkeydown = event => {
    if (event.key === 'Enter' && !settings.disabled && settings.href === undefined && settings.onPress) {
      event.preventDefault();
      link.click();
    }
  };
  update(initial);
  return { update, dispose() { link.onclick = link.onkeydown = null; link.replaceChildren(); } };
}

export function createLink(host: HTMLElement, settings: LinkSettings) {
  return mountElement(host, 'a', attachLink, settings);
}
