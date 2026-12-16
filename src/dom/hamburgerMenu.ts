/** Manages selection for hamburger menu. */

import { bindNavigationItems, type NavigationItem, type NavigationOptions } from './navigationItems';
import { bindNavigationRail, type HamburgerTriggerSettings, type NavigationRailSettings } from './navigationRail';
import { mountElement } from './control';

export type { NavigationItem } from './navigationItems';

export interface HamburgerMenuSettings<T extends string = string> extends NavigationOptions<T>, NavigationRailSettings, HamburgerTriggerSettings {
  items: readonly NavigationItem<T>[];
  onSelect: (id: T) => void;
}

export function attachHamburgerMenu<T extends string>(root: HTMLElement, initial: HamburgerMenuSettings<T>) {
  const nav = root.ownerDocument.createElement('nav');
  nav.className = 'nav-list';
  let options = initial;
  const rail = bindNavigationRail(root, nav, initial, 'hamburger', query => items.update(options.items, query));
  const items = bindNavigationItems(nav, () => options, rail.compact);
  function update(next: HamburgerMenuSettings<T>) {
    options = next;
    rail.update(next);
  }
  update(initial);
  return {
    update,
    dispose() { items.dispose(); rail.dispose(); },
  };
}

export const createHamburgerMenu = <T extends string>(host: HTMLElement, options: HamburgerMenuSettings<T>) =>
  mountElement(host, 'aside', attachHamburgerMenu<T>, options);
