/** Registers browser controls such as breadcrumbs, button group, card as custom elements with lifecycle cleanup. */

import {
  createBreadcrumbs, createButtonGroup, createCard, createCollapse, createProgressBar, createSection,
  type BreadcrumbsSettings, type ButtonGroupSettings, type CardSettings,
  type CollapseSettings, type ProgressBarSettings, type SectionSettings,
} from '../dom/controls';
import { defineControl } from './defineControl';

export interface BreadcrumbsElement extends HTMLElement { settings?: BreadcrumbsSettings }
export interface ButtonGroupElement extends HTMLElement { settings?: ButtonGroupSettings }
export interface CardElement extends HTMLElement { settings?: CardSettings }
export interface CollapseElement extends HTMLElement { settings?: CollapseSettings }
export interface ProgressBarElement extends HTMLElement { settings?: ProgressBarSettings }
export interface SectionElement extends HTMLElement { settings?: SectionSettings }

export function defineBreadcrumbs(name = 'ui-breadcrumbs', doc?: Document) {
  defineControl(name, createBreadcrumbs, doc);
}
export function defineButtonGroup(name = 'ui-button-group', doc?: Document) {
  defineControl(name, createButtonGroup, doc);
}
export function defineCard(name = 'ui-card', doc?: Document) {
  defineControl(name, createCard, doc);
}
export function defineCollapse(name = 'ui-collapse', doc?: Document) {
  defineControl(name, createCollapse, doc);
}
export function defineProgressBar(name = 'ui-progress-bar', doc?: Document) {
  defineControl(name, createProgressBar, doc);
}
export function defineSection(name = 'ui-section', doc?: Document) {
  defineControl(name, createSection, doc);
}
