/** Creates icon and toggle buttons with shared styling and accessible settings. */

import { attachActionButton, type ActionButtonSettings } from './actionButton';
import { mountElement } from './control';
import type { IconName } from './icon';
import * as icons from './iconShapes';
import { renderIcon } from './renderIcon';

export interface IconButtonSettings extends Pick<ActionButtonSettings, 'type' | 'disabled' | 'tooltip' | 'className' | 'onClick'> {
  label: string;
  icon: IconName | Node;
  variant?: 'transparent' | 'bordered';
}

export interface IconToggleButtonSettings extends IconButtonSettings {
  active: boolean;
  activeIcon?: IconName | Node;
}

export function iconButtonClass(variant: IconButtonSettings['variant'], className?: string) {
  return ['ui-icon-button', variant === 'bordered' && 'app-toggle-button', className].filter(Boolean).join(' ');
}

export function buttonIcon(name: IconName, hidden: boolean) {
  const tree = icons[name]({ hidden, direction: 'right', size: 'var(--icon-size)' });
  tree.attrs = { ...tree.attrs, 'aria-hidden': 'true' };
  return tree;
}

function mountIconButton<S extends IconButtonSettings | IconToggleButtonSettings>(host: HTMLElement, initial: S) {
  return mountElement(host, 'button', (button, settings) => {
    let previous: IconName | Node | undefined, hidden = false, content: Node;
    function options(next: S) {
      const { active, activeIcon }: Partial<IconToggleButtonSettings> = next;
      const icon = active ? activeIcon ?? next.icon : next.icon;
      const hide = icon === 'VisibilityIcon' && active === false;
      if (icon !== previous || hidden !== hide) {
        content = typeof icon === 'string' ? renderIcon(button.ownerDocument, buttonIcon(icon, hide)) : icon;
        previous = icon;
        hidden = hide;
      }
      return { ...next, active, content, className: iconButtonClass(next.variant, next.className) };
    }
    const view = attachActionButton(button, 'toolbar', options(settings));
    return { update: next => view.update(options(next)), dispose: view.dispose };
  }, initial);
}

export function createIconButton(host: HTMLElement, settings: IconButtonSettings) {
  return mountIconButton(host, settings);
}

export function createIconToggleButton(host: HTMLElement, settings: IconToggleButtonSettings) {
  return mountIconButton(host, settings);
}
