/** Exports Vue adapters that mount the shared browser controls. */

import type { ControlFactory } from '../dom/control';
import {
  createToolbarDropdown, type ToolbarDropdownSettings,
  createModeSelector, type ModeSelectorSettings,
  createFilterToolbar, type FilterToolbarSettings,
} from '../dom/controls';
import { settingsComponent, bindControlHost } from './settingsComponent';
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
import { defineComponent, h, type PropType } from 'vue';
import { createComboBox, createTabSelector, type ComboBoxSettings, type TabSelectorOptions } from '../dom/controls';

export type { ApplicationTabGroup, ApplicationTabGrouping } from '../dom/controls';

interface Selection {
  onChange(value: string): void;
}
function component<S extends Selection>(
  name: string,
  mount: ControlFactory<S>,
) {
  return defineComponent({
    name,
    props: { settings: { type: Object as PropType<Omit<S, 'onChange'>>, required: true } },
    emits: { change: (_value: string) => true },
    setup(props, { emit }) {
      const onChange = (value: string) => emit('change', value);
      const host = bindControlHost(mount, () => ({ ...props.settings, onChange } as S));
      return () => h('div', { ref: host });
    },
  });
}
export const TabSelector = component<TabSelectorOptions>('TabSelector', createTabSelector);
export const ComboBox = component<ComboBoxSettings>('ComboBox', createComboBox);


const NativeApplicationTabs = settingsComponent<ApplicationTabsSettings>(
  'ApplicationTabControl',
  createApplicationTabs,
);
type TabInstance = InstanceType<typeof NativeApplicationTabs>;

export const ApplicationTabControl = NativeApplicationTabs as unknown as {
  new <T extends ApplicationTabDefinition = ApplicationTabDefinition>(): Omit<TabInstance, '$props'> & {
    $props: Omit<TabInstance['$props'], 'settings'> & { settings: ApplicationTabsSettings<T> };
  };
};

export const NumberInput = settingsComponent<NumberInputSettings>('NumberInput', createNumberInput);
export const Checkbox = settingsComponent<CheckboxSettings>('Checkbox', createCheckbox);
export const ToggleSwitch = settingsComponent<ToggleSwitchSettings>('ToggleSwitch', createToggleSwitch);
export const CountrySelector = settingsComponent<CountrySelectorSettings>(
  'CountrySelector',
  createCountrySelector,
);
export const EmailInput = settingsComponent<ContactInputSettings>('EmailInput', createEmailInput);
export const PhoneInput = settingsComponent<ContactInputSettings>('PhoneInput', createPhoneInput);
export const FilePicker = settingsComponent<FilePickerSettings>('FilePicker', createFilePicker);
export const DropZone = settingsComponent<DropZoneSettings>('DropZone', createDropZone);
export const ModeToggle = settingsComponent<ChoiceSettings>('ModeToggle', createModeToggle);
export const FilterChips = settingsComponent<ChoiceSettings>('FilterChips', createFilterChips);
export { FilePicker as FileInput, FilterChips as FilterSelector };
export const ColorPicker = settingsComponent<ColorPickerSettings>('ColorPicker', createColorPicker);
export const ColorPickerPopover = settingsComponent<ColorPopoverSettings>(
  'ColorPickerPopover',
  createColorPickerPopover,
);
export const CheckTree = settingsComponent<CheckTreeSettings>('CheckTree', createCheckTree);
export const FileTree = settingsComponent<FileTreeSettings>('FileTree', createFileTree);
export const TypeTable = settingsComponent<TypeTableSettings>('TypeTable', createTypeTable);
export const Image = settingsComponent<ImageSettings>('Image', createImage);
export const ImageComparison = settingsComponent<ImageComparisonSettings>('ImageComparison', createImageComparison);
export const ImageCropper = settingsComponent<ImageCropperSettings>('ImageCropper', createImageCropper);
export const TemporalPicker = settingsComponent<TemporalPickerSettings>('TemporalPicker', createTemporalPicker);
export const Accordion = settingsComponent<AccordionSettings>('Accordion', createAccordion);
export const AccordionGroup = settingsComponent<AccordionGroupSettings>('AccordionGroup', createAccordionGroup);
export const CopyableLabel = settingsComponent<CopyableLabelSettings>('CopyableLabel', createCopyableLabel);
export const SearchInput = settingsComponent<SearchInputSettings>('SearchInput', createSearchInput);
export const ChoiceToggle = settingsComponent<ChoiceToggleSettings>('ChoiceToggle', createChoiceToggle);
export const SegmentedToggle = ChoiceToggle;
export const HamburgerMenu = settingsComponent<HamburgerMenuSettings>('HamburgerMenu', createHamburgerMenu);
export const SidebarNavigation = settingsComponent<SidebarNavigationSettings>('SidebarNavigation', createSidebarNavigation);
export const AccordionToggle = settingsComponent<ActionButtonSettings>(
  'AccordionToggle',
  createAccordionToggle,
);
export const ExpandToggleButton = settingsComponent<ActionButtonSettings>(
  'ExpandToggleButton',
  createExpandToggleButton,
);
export const SquareAddButton = settingsComponent<ActionButtonSettings>(
  'SquareAddButton',
  createSquareAddButton,
);
export const HamburgerButton = settingsComponent<ActionButtonSettings>(
  'HamburgerButton',
  createHamburgerButton,
);
export const VisibilityToggleButton = settingsComponent<ActionButtonSettings>(
  'VisibilityToggleButton',
  createVisibilityToggleButton,
);
export const IconButton = settingsComponent<IconButtonSettings>('IconButton', createIconButton);

export const IconToggleButton = settingsComponent<IconToggleButtonSettings>('IconToggleButton', createIconToggleButton);

export const FavoriteToggleButton = settingsComponent<ActionButtonSettings>(
  'FavoriteToggleButton',
  createFavoriteToggleButton,
);
export const ToolbarButton = settingsComponent<ActionButtonSettings>(
  'ToolbarButton',
  createToolbarButton,
);

export const ToggleButton = settingsComponent<ActionButtonSettings>(
  'ToggleButton',
  createToggleButton,
);

export const SurfaceIconButton = settingsComponent<ActionButtonSettings>(
  'SurfaceIconButton',
  createSurfaceIconButton,
);
export const ThemeSwitch = settingsComponent<ThemeSwitchSettings>('ThemeSwitch', createThemeSwitch);
export const PlayButton = settingsComponent<PlayButtonSettings>('PlayButton', createPlayButton);

export const DatePicker = settingsComponent<DateOrTimeSettings>('DatePicker', createDatePicker);
export const TimePicker = settingsComponent<DateOrTimeSettings>('TimePicker', createTimePicker);
export const DateTimePicker = settingsComponent<DateOrTimeSettings>('DateTimePicker', createDateTimePicker);

export const ContextMenu = settingsComponent<ContextMenuSettings>('ContextMenu', openContextMenu);

export const Dialog = settingsComponent<DialogSettings>('Dialog', createDialog);

export const ConfirmationDialog = settingsComponent<ConfirmationSettings>(
  'ConfirmationDialog',
  createConfirmationDialog,
);

export const TextInputDialog = settingsComponent<TextInputSettings>('TextInputDialog', createTextInputDialog);

export * from './workspace';
export * from './composition';
export { Splitter } from './Splitter';

export * from './additionalControls';
export * from './collectionControls';

export const ToolbarDropdown = settingsComponent<ToolbarDropdownSettings>('ToolbarDropdown', createToolbarDropdown);

export const ModeSelector = settingsComponent<ModeSelectorSettings>('ModeSelector', createModeSelector);

export const FilterToolbar = settingsComponent<FilterToolbarSettings>('FilterToolbar', createFilterToolbar);
