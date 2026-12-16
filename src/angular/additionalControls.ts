/** Mounts browser controls such as menu bar, navigation menu, password input through Angular inputs and lifecycle hooks. */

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
import { Component, input } from '@angular/core';
import { mountControl } from './mountControl';

@Component({ selector: 'ui-menu-bar', standalone: true, template: '' })
export class MenuBar {
  readonly settings = input.required<MenuBarSettings>();
  constructor() { mountControl(createMenuBar, () => this.settings()); }
}

@Component({ selector: 'ui-navigation-menu', standalone: true, template: '' })
export class NavigationMenu {
  readonly settings = input.required<NavigationMenuSettings>();
  constructor() { mountControl(createNavigationMenu, () => this.settings()); }
}

@Component({ selector: 'ui-password-input', standalone: true, template: '' })
export class PasswordInput {
  readonly settings = input.required<PasswordInputSettings>();
  constructor() { mountControl(createPasswordInput, () => this.settings()); }
}

@Component({ selector: 'ui-one-time-password', standalone: true, template: '' })
export class OneTimePassword {
  readonly settings = input.required<OneTimePasswordSettings>();
  constructor() { mountControl(createOneTimePassword, () => this.settings()); }
}

@Component({ selector: 'ui-multi-toggle', standalone: true, template: '' })
export class MultiToggle {
  readonly settings = input.required<MultiToggleSettings>();
  constructor() { mountControl(createMultiToggle, () => this.settings()); }
}

@Component({ selector: 'ui-context-menu-region', standalone: true, template: '' })
export class ContextMenuRegion {
  readonly settings = input.required<ContextMenuRegionSettings>();
  constructor() { mountControl(createContextMenuRegion, () => this.settings()); }
}

@Component({ selector: 'ui-separator', standalone: true, template: '' })
export class Separator {
  readonly settings = input.required<SeparatorSettings>();
  constructor() { mountControl(createSeparator, () => this.settings()); }
}
