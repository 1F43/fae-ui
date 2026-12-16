/** Provides autocomplete and checkbox group for collection controls. */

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
import { settingsComponent } from './settingsComponent';

export const Autocomplete = settingsComponent('Autocomplete', createAutocomplete);
export const CheckboxGroup = settingsComponent('CheckboxGroup', createCheckboxGroup);
export const Form = settingsComponent('Form', createForm);
export const Link = settingsComponent('Link', createLink);
export const Menu = settingsComponent('Menu', createMenu);
export const Meter = settingsComponent('Meter', createMeter);
export const Flyout = settingsComponent('Flyout', createFlyout);

export const PreviewTrigger = settingsComponent('PreviewTrigger', createPreviewTrigger);
export const ProgressList = settingsComponent('ProgressList', createProgressList);
export const Sheet = settingsComponent('Sheet', createSheet);
export const TagGroup = settingsComponent('TagGroup', createTagGroup);
export const TokenField = settingsComponent('TokenField', createTokenField);
export const Tabs = settingsComponent('Tabs', createTabs);
