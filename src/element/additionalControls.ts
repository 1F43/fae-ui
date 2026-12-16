/** Registers browser controls such as menu bar, navigation menu, password input as custom elements with lifecycle cleanup. */

import {
  createMenuBar,
  type MenuBarSettings,
  createNavigationMenu,
  type NavigationMenuSettings,
  createPasswordInput,
  type PasswordInputSettings,
  createOneTimePassword,
  type OneTimePasswordSettings,
  createMultiToggle,
  type MultiToggleSettings,
  createContextMenuRegion,
  type ContextMenuRegionSettings,
  createSeparator,
  type SeparatorSettings,
} from '../dom/controls';
import { defineControl } from './defineControl';

export function defineMenuBar(name = 'ui-menu-bar') {
  defineControl<MenuBarSettings>(name, createMenuBar);
}

export function defineNavigationMenu(name = 'ui-navigation-menu') {
  defineControl<NavigationMenuSettings>(name, createNavigationMenu);
}

export function definePasswordInput(name = 'ui-password-input') {
  defineControl<PasswordInputSettings>(name, createPasswordInput);
}

export function defineOneTimePassword(name = 'ui-one-time-password') {
  defineControl<OneTimePasswordSettings>(name, createOneTimePassword);
}

export function defineMultiToggle(name = 'ui-multi-toggle') {
  defineControl<MultiToggleSettings>(name, createMultiToggle);
}

export function defineContextMenuRegion(name = 'ui-context-menu-region') {
  defineControl<ContextMenuRegionSettings>(name, createContextMenuRegion);
}

export function defineSeparator(name = 'ui-separator') {
  defineControl<SeparatorSettings>(name, createSeparator);
}
