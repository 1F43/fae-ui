/** Mounts browser controls such as accordion toggle, expand toggle button, square add button through Angular inputs and lifecycle hooks. */

import {
  createAccordionToggle,
  createExpandToggleButton,
  createIconButton, type IconButtonSettings,
  createIconToggleButton, type IconToggleButtonSettings,
  createFavoriteToggleButton,
  createHamburgerButton,
  createSquareAddButton,
  createToolbarButton,
  createToggleButton,
  createSurfaceIconButton,
  createThemeSwitch,
  type ThemeSwitchSettings,
  createPlayButton,
  type PlayButtonSettings,
  createVisibilityToggleButton,
  type ActionButtonSettings,
} from '../dom/controls';
import { mountControl } from './mountControl';
import { Component, input } from '@angular/core';

@Component({ selector: 'ui-accordion-toggle', standalone: true, template: '' })
export class AccordionToggle {
  readonly settings = input.required<ActionButtonSettings>();
  constructor() {
    mountControl<ActionButtonSettings>(createAccordionToggle, () => this.settings());
  }
}

@Component({ selector: 'ui-expand-toggle-button', standalone: true, template: '' })
export class ExpandToggleButton {
  readonly settings = input.required<ActionButtonSettings>();
  constructor() {
    mountControl<ActionButtonSettings>(createExpandToggleButton, () => this.settings());
  }
}

@Component({ selector: 'ui-square-add-button', standalone: true, template: '' })
export class SquareAddButton {
  readonly settings = input.required<ActionButtonSettings>();
  constructor() {
    mountControl<ActionButtonSettings>(createSquareAddButton, () => this.settings());
  }
}

@Component({ selector: 'ui-hamburger-button', standalone: true, template: '' })
export class HamburgerButton {
  readonly settings = input.required<ActionButtonSettings>();
  constructor() {
    mountControl<ActionButtonSettings>(createHamburgerButton, () => this.settings());
  }
}

@Component({ selector: 'ui-visibility-toggle-button', standalone: true, template: '' })
export class VisibilityToggleButton {
  readonly settings = input.required<ActionButtonSettings>();
  constructor() {
    mountControl<ActionButtonSettings>(createVisibilityToggleButton, () => this.settings());
  }
}

@Component({ selector: 'ui-icon-button', standalone: true, template: '' })
export class IconButton {
  readonly settings = input.required<IconButtonSettings>();
  constructor() {
    mountControl<IconButtonSettings>(createIconButton, () => this.settings());
  }
}

@Component({ selector: 'ui-icon-toggle-button', standalone: true, template: '' })
export class IconToggleButton {
  readonly settings = input.required<IconToggleButtonSettings>();
  constructor() {
    mountControl<IconToggleButtonSettings>(createIconToggleButton, () => this.settings());
  }
}

@Component({ selector: 'ui-favorite-toggle-button', standalone: true, template: '' })
export class FavoriteToggleButton {
  readonly settings = input.required<ActionButtonSettings>();
  constructor() {
    mountControl<ActionButtonSettings>(createFavoriteToggleButton, () => this.settings());
  }
}

@Component({ selector: 'ui-toolbar-button', standalone: true, template: '' })
export class ToolbarButton {
  readonly settings = input.required<ActionButtonSettings>();
  constructor() {
    mountControl<ActionButtonSettings>(createToolbarButton, () => this.settings());
  }
}

@Component({ selector: 'ui-toggle-button', standalone: true, template: '' })
export class ToggleButton {
  readonly settings = input.required<ActionButtonSettings>();
  constructor() {
    mountControl<ActionButtonSettings>(createToggleButton, () => this.settings());
  }
}

@Component({ selector: 'ui-surface-icon-button', standalone: true, template: '' })
export class SurfaceIconButton {
  readonly settings = input.required<ActionButtonSettings>();
  constructor() {
    mountControl<ActionButtonSettings>(createSurfaceIconButton, () => this.settings());
  }
}

@Component({ selector: 'ui-theme-switch', standalone: true, template: '' })
export class ThemeSwitch {
  readonly settings = input.required<ThemeSwitchSettings>();
  constructor() {
    mountControl<ThemeSwitchSettings>(createThemeSwitch, () => this.settings());
  }
}

@Component({ selector: 'ui-play-button', standalone: true, template: '' })
export class PlayButton {
  readonly settings = input.required<PlayButtonSettings>();
  constructor() {
    mountControl<PlayButtonSettings>(createPlayButton, () => this.settings());
  }
}
