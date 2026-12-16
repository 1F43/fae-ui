/** Registers browser controls such as tab selector, combo box, application tab control as custom elements with lifecycle cleanup. */

import type { ControlFactory } from '../dom/control';
import {
  createToolbarDropdown, type ToolbarDropdownSettings,
  createModeSelector, type ModeSelectorSettings,
  createFilterToolbar, type FilterToolbarSettings,
} from '../dom/controls';
import { defineControl } from './defineControl';
import {
  createAccordion,
  createAccordionGroup,
  createCopyableLabel,
  createSearchInput,
  createChoiceToggle,
  createHamburgerMenu,
  createSidebarNavigation,
  openContextMenu,
  createTextInputDialog,
  type TextInputSettings,
  createConfirmationDialog,
  type ConfirmationSettings,
  createDialog,
  type DialogSettings,
  type ContextMenuSettings,
  createAccordionToggle,
  createExpandToggleButton,
  createSquareAddButton,
  createHamburgerButton,
  createVisibilityToggleButton,
  createIconButton, type IconButtonSettings,
  createIconToggleButton, type IconToggleButtonSettings,
  createFavoriteToggleButton,
  createToolbarButton,
  createToggleButton,
  createSurfaceIconButton,
  createThemeSwitch,
  type ThemeSwitchSettings,
  createPlayButton,
  type PlayButtonSettings,
  createDatePicker,
  createTimePicker,
  createDateTimePicker,
  type AccordionSettings,
  type AccordionGroupSettings,
  type CopyableLabelSettings,
  type SearchInputSettings,
  type ChoiceToggleSettings,
  type HamburgerMenuSettings,
  type SidebarNavigationSettings,
  type ActionButtonSettings,
  type DateOrTimeSettings,
} from '../dom/controls';
import {
  createColorPicker,
  createColorPickerPopover,
  createCheckTree,
  createFileTree,
  createTypeTable,
  type TypeTableSettings,
  createImage,
  createImageComparison,
  type ImageComparisonSettings,
  createImageCropper,
  type ImageCropperSettings,
  type FileTreeSettings,
  type ImageSettings,
  createTemporalPicker,
  type ColorPickerSettings,
  type ColorPopoverSettings,
  type CheckTreeSettings,
  type TemporalPickerSettings,
} from '../dom/controls';
import {
  createApplicationTabs,
  createNumberInput,
  createCheckbox,
  createToggleSwitch,
  createCountrySelector,
  createEmailInput,
  createPhoneInput,
  createFilePicker,
  createDropZone,
  createModeToggle,
  createFilterChips,
  type ApplicationTabsSettings,
  type ApplicationTabDefinition,
  type NumberInputSettings,
  type CheckboxSettings,
  type ToggleSwitchSettings,
  type CountrySelectorSettings,
  type ContactInputSettings,
  type FilePickerSettings,
  type DropZoneSettings,
  type ChoiceSettings,
} from '../dom/controls';
import { createComboBox, createTabSelector, type ComboBoxSettings, type TabSelectorOptions } from '../dom/controls';

export type { ApplicationTabGroup, ApplicationTabGrouping } from '../dom/controls';

export interface TabSelectorElement extends HTMLElement {
  settings?: Omit<TabSelectorOptions, 'onChange'>;
}

export interface ComboBoxElement extends HTMLElement {
  settings?: Omit<ComboBoxSettings, 'onChange'>;
}

function defineSelectionElement<S extends { onChange(value: string): void }>(
  name: string,
  mount: ControlFactory<S>,
) {
  defineControl<Omit<S, 'onChange'>>(name, (host, settings) => {
    const onChange = (detail: string) => {
      host.dispatchEvent(new CustomEvent('selection-change', { detail, bubbles: true, composed: true }));
    };
    const view = mount(host, { ...settings, onChange } as S);
    return { update: (next) => view.update({ ...next, onChange } as S), dispose: view.dispose };
  });
}
export function defineTabSelector(name = 'ui-tab-selector') {
  defineSelectionElement(name, createTabSelector);
}
export function defineComboBox(name = 'ui-combo-box') {
  defineSelectionElement(name, createComboBox);
}
export interface ApplicationTabControlElement<T extends ApplicationTabDefinition = ApplicationTabDefinition>
  extends HTMLElement {
  settings?: ApplicationTabsSettings<T>;
}
export function defineApplicationTabControl(name = 'ui-application-tabs') {
  defineControl<ApplicationTabsSettings>(name, createApplicationTabs);
}
export interface NumberInputElement extends HTMLElement {
  settings?: NumberInputSettings;
}
export function defineNumberInput(name = 'ui-number-input') {
  defineControl<NumberInputSettings>(name, createNumberInput);
}
export interface CheckboxElement extends HTMLElement {
  settings?: CheckboxSettings;
}
export function defineCheckbox(name = 'ui-checkbox') {
  defineControl<CheckboxSettings>(name, createCheckbox);
}
export interface ToggleSwitchElement extends HTMLElement {
  settings?: ToggleSwitchSettings;
}
export function defineToggleSwitch(name = 'ui-toggle-switch') {
  defineControl<ToggleSwitchSettings>(name, createToggleSwitch);
}
export interface CountrySelectorElement extends HTMLElement {
  settings?: CountrySelectorSettings;
}
export function defineCountrySelector(name = 'ui-country-selector') {
  defineControl<CountrySelectorSettings>(name, createCountrySelector);
}
export interface EmailInputElement extends HTMLElement {
  settings?: ContactInputSettings;
}
export function defineEmailInput(name = 'ui-email-input') {
  defineControl<ContactInputSettings>(name, createEmailInput);
}
export interface PhoneInputElement extends HTMLElement {
  settings?: ContactInputSettings;
}
export function definePhoneInput(name = 'ui-phone-input') {
  defineControl<ContactInputSettings>(name, createPhoneInput);
}
export interface FilePickerElement extends HTMLElement {
  settings?: FilePickerSettings;
}
export function defineFilePicker(name = 'ui-file-picker') {
  defineControl<FilePickerSettings>(name, createFilePicker);
}
export interface DropZoneElement extends HTMLElement {
  settings?: DropZoneSettings;
}
export function defineDropZone(name = 'ui-drop-zone') {
  defineControl<DropZoneSettings>(name, createDropZone);
}
export type FileInputElement = FilePickerElement;
export function defineFileInput(name = 'ui-file-input') {
  defineFilePicker(name);
}
export interface ModeToggleElement extends HTMLElement {
  settings?: ChoiceSettings;
}
export function defineModeToggle(name = 'ui-mode-toggle') {
  defineControl<ChoiceSettings>(name, createModeToggle);
}
export interface FilterChipsElement extends HTMLElement {
  settings?: ChoiceSettings;
}
export function defineFilterChips(name = 'ui-filter-chips') {
  defineControl<ChoiceSettings>(name, createFilterChips);
}
export type FilterSelectorElement = FilterChipsElement;
export function defineFilterSelector(name = 'ui-filter-selector') {
  defineFilterChips(name);
}
export interface ColorPickerElement extends HTMLElement {
  settings?: ColorPickerSettings;
}
export function defineColorPicker(name = 'ui-color-picker') {
  defineControl<ColorPickerSettings>(name, createColorPicker);
}
export interface ColorPickerPopoverElement extends HTMLElement {
  settings?: ColorPopoverSettings;
}
export function defineColorPickerPopover(name = 'ui-color-picker-popover') {
  defineControl<ColorPopoverSettings>(name, createColorPickerPopover);
}
export interface FileTreeElement extends HTMLElement {
  settings?: FileTreeSettings;
}
export function defineFileTree(name = 'ui-file-tree', doc?: Document) {
  defineControl<FileTreeSettings>(name, createFileTree, doc);
}

export interface TypeTableElement extends HTMLElement {
  settings?: TypeTableSettings;
}
export function defineTypeTable(name = 'ui-type-table', doc?: Document) {
  defineControl<TypeTableSettings>(name, createTypeTable, doc);
}


export interface ImageElement extends HTMLElement {
  settings?: ImageSettings;
}
export function defineImage(name = 'ui-image', doc?: Document) {
  defineControl<ImageSettings>(name, createImage, doc);
}

export interface ImageComparisonElement extends HTMLElement {
  settings?: ImageComparisonSettings;
}
export function defineImageComparison(name = 'ui-image-comparison', doc?: Document) {
  defineControl<ImageComparisonSettings>(name, createImageComparison, doc);
}
export interface ImageCropperElement extends HTMLElement {
  settings?: ImageCropperSettings;
}
export function defineImageCropper(name = 'ui-image-cropper', doc?: Document) {
  defineControl<ImageCropperSettings>(name, createImageCropper, doc);
}

export interface CheckTreeElement extends HTMLElement {
  settings?: CheckTreeSettings;
}
export function defineCheckTree(name = 'ui-check-tree') {
  defineControl<CheckTreeSettings>(name, createCheckTree);
}
export interface TemporalPickerElement extends HTMLElement {
  settings?: TemporalPickerSettings;
}
export function defineTemporalPicker(name = 'ui-temporal-picker') {
  defineControl<TemporalPickerSettings>(name, createTemporalPicker);
}
export interface AccordionElement extends HTMLElement {
  settings?: AccordionSettings;
}
export function defineAccordion(name = 'ui-accordion') {
  defineControl<AccordionSettings>(name, createAccordion);
}
export function defineAccordionGroup(name = 'ui-accordion-group') {
  defineControl<AccordionGroupSettings>(name, createAccordionGroup);
}
export interface CopyableLabelElement extends HTMLElement {
  settings?: CopyableLabelSettings;
}
export function defineCopyableLabel(name = 'ui-copyable-label') {
  defineControl<CopyableLabelSettings>(name, createCopyableLabel);
}
export interface SearchInputElement extends HTMLElement {
  settings?: SearchInputSettings;
}
export function defineSearchInput(name = 'ui-search-input') {
  defineControl<SearchInputSettings>(name, createSearchInput);
}
export interface ChoiceToggleElement extends HTMLElement {
  settings?: ChoiceToggleSettings;
}
export type SegmentedToggleElement = ChoiceToggleElement;
export function defineChoiceToggle(name = 'ui-choice-toggle') {
  defineControl<ChoiceToggleSettings>(name, createChoiceToggle);
}
export function defineSegmentedToggle(name = 'ui-segmented-toggle') {
  defineChoiceToggle(name);
}
export interface HamburgerMenuElement extends HTMLElement {
  settings?: HamburgerMenuSettings;
}
export function defineHamburgerMenu(name = 'ui-hamburger-menu') {
  defineControl<HamburgerMenuSettings>(name, createHamburgerMenu);
}

export interface SidebarNavigationElement extends HTMLElement {
  settings?: SidebarNavigationSettings;
}
export function defineSidebarNavigation(name = 'ui-sidebar-navigation') {
  defineControl<SidebarNavigationSettings>(name, createSidebarNavigation);
}
export interface AccordionToggleElement extends HTMLElement {
  settings?: ActionButtonSettings;
}
export function defineAccordionToggle(name = 'ui-accordion-toggle') {
  defineControl<ActionButtonSettings>(name, createAccordionToggle);
}
export interface ExpandToggleButtonElement extends HTMLElement {
  settings?: ActionButtonSettings;
}
export function defineExpandToggleButton(name = 'ui-expand-toggle-button') {
  defineControl<ActionButtonSettings>(name, createExpandToggleButton);
}
export interface SquareAddButtonElement extends HTMLElement {
  settings?: ActionButtonSettings;
}
export function defineSquareAddButton(name = 'ui-square-add-button') {
  defineControl<ActionButtonSettings>(name, createSquareAddButton);
}
export interface HamburgerButtonElement extends HTMLElement {
  settings?: ActionButtonSettings;
}
export function defineHamburgerButton(name = 'ui-hamburger-button') {
  defineControl<ActionButtonSettings>(name, createHamburgerButton);
}
export interface VisibilityToggleButtonElement extends HTMLElement {
  settings?: ActionButtonSettings;
}
export function defineVisibilityToggleButton(name = 'ui-visibility-toggle-button') {
  defineControl<ActionButtonSettings>(name, createVisibilityToggleButton);
}
export interface IconButtonElement extends HTMLElement {
  settings?: IconButtonSettings;
}
export function defineIconButton(name = 'ui-icon-button') {
  defineControl<IconButtonSettings>(name, createIconButton);
}

export interface IconToggleButtonElement extends HTMLElement {
  settings?: IconToggleButtonSettings;
}
export function defineIconToggleButton(name = 'ui-icon-toggle-button') {
  defineControl<IconToggleButtonSettings>(name, createIconToggleButton);
}

export interface FavoriteToggleButtonElement extends HTMLElement {
  settings?: ActionButtonSettings;
}
export function defineFavoriteToggleButton(name = 'ui-favorite-toggle-button') {
  defineControl<ActionButtonSettings>(name, createFavoriteToggleButton);
}
export interface ToolbarButtonElement extends HTMLElement {
  settings?: ActionButtonSettings;
}
export function defineToolbarButton(name = 'ui-toolbar-button') {
  defineControl<ActionButtonSettings>(name, createToolbarButton);
}

export interface ToggleButtonElement extends HTMLElement {
  settings?: ActionButtonSettings;
}
export function defineToggleButton(name = 'ui-toggle-button') {
  defineControl<ActionButtonSettings>(name, createToggleButton);
}

export interface SurfaceIconButtonElement extends HTMLElement {
  settings?: ActionButtonSettings;
}
export function defineSurfaceIconButton(name = 'ui-surface-icon-button') {
  defineControl<ActionButtonSettings>(name, createSurfaceIconButton);
}
export interface ThemeSwitchElement extends HTMLElement {
  settings?: ThemeSwitchSettings;
}
export function defineThemeSwitch(name = 'ui-theme-switch') {
  defineControl<ThemeSwitchSettings>(name, createThemeSwitch);
}
export interface PlayButtonElement extends HTMLElement {
  settings?: PlayButtonSettings;
}
export function definePlayButton(name = 'ui-play-button') {
  defineControl<PlayButtonSettings>(name, createPlayButton);
}

export interface DatePickerElement extends HTMLElement {
  settings?: DateOrTimeSettings;
}
export function defineDatePicker(name = 'ui-date-picker') {
  defineControl<DateOrTimeSettings>(name, createDatePicker);
}
export interface TimePickerElement extends HTMLElement {
  settings?: DateOrTimeSettings;
}
export function defineTimePicker(name = 'ui-time-picker') {
  defineControl<DateOrTimeSettings>(name, createTimePicker);
}
export interface DateTimePickerElement extends HTMLElement {
  settings?: DateOrTimeSettings;
}
export function defineDateTimePicker(name = 'ui-date-time-picker') {
  defineControl<DateOrTimeSettings>(name, createDateTimePicker);
}

export interface ContextMenuElement extends HTMLElement {
  settings?: ContextMenuSettings;
}
export function defineContextMenu(name = 'ui-context-menu') {
  defineControl<ContextMenuSettings>(name, openContextMenu);
}

export interface DialogElement extends HTMLElement {
  settings?: DialogSettings;
}
export function defineDialog(name = 'ui-dialog', ownerDocument?: Document) {
  defineControl<DialogSettings>(name, createDialog, ownerDocument, true);
}

export interface ConfirmationDialogElement extends HTMLElement {
  settings?: ConfirmationSettings;
}
export function defineConfirmationDialog(name = 'ui-confirmation-dialog', ownerDocument?: Document) {
  defineControl<ConfirmationSettings>(name, createConfirmationDialog, ownerDocument, true);
}

export interface TextInputDialogElement extends HTMLElement {
  settings?: TextInputSettings;
}
export function defineTextInputDialog(name = 'ui-text-input-dialog', ownerDocument?: Document) {
  defineControl<TextInputSettings>(name, createTextInputDialog, ownerDocument, true);
}

export * from './workspace';
export * from './composition';
export { defineSplitter, type SplitterElement } from './splitter';

export * from './additionalControls';
export * from './collectionControls';

export interface ToolbarDropdownElement extends HTMLElement {
  settings?: ToolbarDropdownSettings;
}
export function defineToolbarDropdown(name = 'ui-toolbar-dropdown', doc?: Document) {
  defineControl<ToolbarDropdownSettings>(name, createToolbarDropdown, doc);
}

export interface ModeSelectorElement extends HTMLElement {
  settings?: ModeSelectorSettings;
}
export function defineModeSelector(name = 'ui-mode-selector', doc?: Document) {
  defineControl<ModeSelectorSettings>(name, createModeSelector, doc);
}

export interface FilterToolbarElement extends HTMLElement {
  settings?: FilterToolbarSettings;
}
export function defineFilterToolbar(name = 'ui-filter-toolbar', doc?: Document) {
  defineControl<FilterToolbarSettings>(name, createFilterToolbar, doc);
}
