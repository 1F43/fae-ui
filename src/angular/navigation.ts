/** Mounts browser controls such as application tab control, accordion, accordion group through Angular inputs and lifecycle hooks. */

import {
  createAccordion,
  createAccordionGroup,
  createApplicationTabs,
  createHamburgerMenu,
  createSidebarNavigation,
  type AccordionSettings,
  type AccordionGroupSettings,
  type ApplicationTabDefinition,
  type ApplicationTabsSettings,
  type HamburgerMenuSettings,
  type SidebarNavigationSettings,
} from '../dom/controls';
import { mountControl } from './mountControl';
import { Component, input } from '@angular/core';

export type { ApplicationTabGroup, ApplicationTabGrouping } from '../dom/controls';

@Component({ selector: 'ui-application-tabs', standalone: true, template: '' })
export class ApplicationTabControl<T extends ApplicationTabDefinition = ApplicationTabDefinition> {
  readonly settings = input.required<ApplicationTabsSettings<T>>();
  constructor() {
    mountControl<ApplicationTabsSettings<T>>(createApplicationTabs, () => this.settings());
  }
}

@Component({ selector: 'ui-accordion', standalone: true, template: '' })
export class Accordion {
  readonly settings = input.required<AccordionSettings>();
  constructor() {
    mountControl<AccordionSettings>(createAccordion, () => this.settings());
  }
}

@Component({ selector: 'ui-accordion-group', standalone: true, template: '' })
export class AccordionGroup {
  readonly settings = input.required<AccordionGroupSettings>();
  constructor() {
    mountControl(createAccordionGroup, () => this.settings());
  }
}

@Component({ selector: 'ui-hamburger-menu', standalone: true, template: '' })
export class HamburgerMenu {
  readonly settings = input.required<HamburgerMenuSettings>();
  constructor() {
    mountControl<HamburgerMenuSettings>(createHamburgerMenu, () => this.settings());
  }
}

@Component({ selector: 'ui-sidebar-navigation', standalone: true, template: '' })
export class SidebarNavigation {
  readonly settings = input.required<SidebarNavigationSettings>();
  constructor() {
    mountControl<SidebarNavigationSettings>(createSidebarNavigation, () => this.settings());
  }
}
