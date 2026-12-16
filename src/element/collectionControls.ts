/** Registers browser controls such as autocomplete, checkbox group, form as custom elements with lifecycle cleanup. */

import {
  createAutocomplete,
  createCheckboxGroup,
  createForm,
  createLink,
  createMenu,
  createMeter,
  createFlyout,
  createPreviewTrigger,
  createProgressList,
  createSheet,
  createTagGroup,
  createTokenField,
  createTabs,
} from '../dom/controls';
import { defineControl } from './defineControl';

export function defineAutocomplete(name = 'ui-autocomplete') {
  defineControl(name, createAutocomplete);
}

export function defineCheckboxGroup(name = 'ui-checkbox-group') {
  defineControl(name, createCheckboxGroup);
}

export function defineForm(name = 'ui-form') {
  defineControl(name, createForm);
}

export function defineLink(name = 'ui-link') {
  defineControl(name, createLink);
}

export function defineMenu(name = 'ui-menu') {
  defineControl(name, createMenu);
}

export function defineMeter(name = 'ui-meter') {
  defineControl(name, createMeter);
}

export function defineFlyout(name = 'ui-flyout') {
  defineControl(name, createFlyout);
}

export function definePreviewTrigger(name = 'ui-preview-trigger') {
  defineControl(name, createPreviewTrigger);
}

export function defineProgressList(name = 'ui-progress-list') {
  defineControl(name, createProgressList);
}

export function defineSheet(name = 'ui-sheet') {
  defineControl(name, createSheet);
}

export function defineTagGroup(name = 'ui-tag-group') {
  defineControl(name, createTagGroup);
}

export function defineTokenField(name = 'ui-token-field') {
  defineControl(name, createTokenField);
}

export function defineTabs(name = 'ui-tabs') {
  defineControl(name, createTabs);
}
