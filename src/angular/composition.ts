/** Mounts browser controls such as breadcrumbs, button group, card through Angular inputs and lifecycle hooks. */

import { Component, input } from '@angular/core';
import {
  createBreadcrumbs, createButtonGroup, createCard, createCollapse, createProgressBar, createSection,
  type BreadcrumbsSettings, type ButtonGroupSettings, type CardSettings,
  type CollapseSettings, type ProgressBarSettings, type SectionSettings,
} from '../dom/controls';
import { mountControl } from './mountControl';

@Component({ selector: 'ui-breadcrumbs', standalone: true, template: '' })
export class Breadcrumbs {
  readonly settings = input.required<BreadcrumbsSettings>();
  constructor() { mountControl(createBreadcrumbs, () => this.settings()); }
}

@Component({ selector: 'ui-button-group', standalone: true, template: '' })
export class ButtonGroup {
  readonly settings = input.required<ButtonGroupSettings>();
  constructor() { mountControl(createButtonGroup, () => this.settings()); }
}

@Component({ selector: 'ui-card', standalone: true, template: '' })
export class Card {
  readonly settings = input.required<CardSettings>();
  constructor() { mountControl(createCard, () => this.settings()); }
}

@Component({ selector: 'ui-collapse', standalone: true, template: '' })
export class Collapse {
  readonly settings = input.required<CollapseSettings>();
  constructor() { mountControl(createCollapse, () => this.settings()); }
}

@Component({ selector: 'ui-progress-bar', standalone: true, template: '' })
export class ProgressBar {
  readonly settings = input.required<ProgressBarSettings>();
  constructor() { mountControl(createProgressBar, () => this.settings()); }
}

@Component({ selector: 'ui-section', standalone: true, template: '' })
export class Section {
  readonly settings = input.required<SectionSettings>();
  constructor() { mountControl(createSection, () => this.settings()); }
}
