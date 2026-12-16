/** Mounts browser controls such as autocomplete, checkbox group, form through Angular inputs and lifecycle hooks. */

import {
  createAutocomplete, type AutocompleteSettings,
  createCheckboxGroup, type CheckboxGroupSettings,
  createForm, type FormSettings,
  createLink, type LinkSettings,
  createMenu, type MenuSettings,
  createMeter, type MeterSettings,
  createFlyout, type FlyoutSettings,
  createPreviewTrigger, type PreviewTriggerSettings,
  createProgressList, type ProgressListSettings,
  createSheet, type SheetSettings,
  createTagGroup, type TagGroupSettings,
  createTokenField, type TokenFieldSettings,
  createTabs, type TabsSettings,
} from '../dom/controls';
import { Component, input } from '@angular/core';
import { mountControl } from './mountControl';

@Component({ selector: 'ui-autocomplete', standalone: true, template: '' })
export class Autocomplete {
  readonly settings = input.required<AutocompleteSettings>();
  constructor() { mountControl(createAutocomplete, () => this.settings()); }
}

@Component({ selector: 'ui-checkbox-group', standalone: true, template: '' })
export class CheckboxGroup {
  readonly settings = input.required<CheckboxGroupSettings>();
  constructor() { mountControl(createCheckboxGroup, () => this.settings()); }
}

@Component({ selector: 'ui-form', standalone: true, template: '' })
export class Form {
  readonly settings = input.required<FormSettings>();
  constructor() { mountControl(createForm, () => this.settings()); }
}

@Component({ selector: 'ui-link', standalone: true, template: '' })
export class Link {
  readonly settings = input.required<LinkSettings>();
  constructor() { mountControl(createLink, () => this.settings()); }
}

@Component({ selector: 'ui-menu', standalone: true, template: '' })
export class Menu {
  readonly settings = input.required<MenuSettings>();
  constructor() { mountControl(createMenu, () => this.settings()); }
}

@Component({ selector: 'ui-meter', standalone: true, template: '' })
export class Meter {
  readonly settings = input.required<MeterSettings>();
  constructor() { mountControl(createMeter, () => this.settings()); }
}

@Component({ selector: 'ui-flyout', standalone: true, template: '' })
export class Flyout {
  readonly settings = input.required<FlyoutSettings>();
  constructor() { mountControl(createFlyout, () => this.settings()); }
}

@Component({ selector: 'ui-preview-trigger', standalone: true, template: '' })
export class PreviewTrigger {
  readonly settings = input.required<PreviewTriggerSettings>();
  constructor() { mountControl(createPreviewTrigger, () => this.settings()); }
}

@Component({ selector: 'ui-progress-list', standalone: true, template: '' })
export class ProgressList {
  readonly settings = input.required<ProgressListSettings>();
  constructor() { mountControl(createProgressList, () => this.settings()); }
}

@Component({ selector: 'ui-sheet', standalone: true, template: '' })
export class Sheet {
  readonly settings = input.required<SheetSettings>();
  constructor() { mountControl(createSheet, () => this.settings()); }
}

@Component({ selector: 'ui-tag-group', standalone: true, template: '' })
export class TagGroup {
  readonly settings = input.required<TagGroupSettings>();
  constructor() { mountControl(createTagGroup, () => this.settings()); }
}

@Component({ selector: 'ui-token-field', standalone: true, template: '' })
export class TokenField {
  readonly settings = input.required<TokenFieldSettings>();
  constructor() { mountControl(createTokenField, () => this.settings()); }
}

@Component({ selector: 'ui-tabs', standalone: true, template: '' })
export class Tabs {
  readonly settings = input.required<TabsSettings>();
  constructor() { mountControl(createTabs, () => this.settings()); }
}
