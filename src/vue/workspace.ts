/** Wraps form, scrolling, dialog, and feedback controls for Vue. */

import {
  createTooltip,
  type TooltipSettings,
  createTextField,
  createTextArea,
  createMultiSelect,
  createTagInput,
  createRadioGroup,
  createSlider,
  createRangeSlider,
  createSplitButton,
  createSplitToggle,
  createToolFlyout,
  createToast,
  createIcon,
  createScrollArea,
  createHorizontalOverflowScroller,
  createHintMessage,
  createPanelHintMessage,
  createSlimLoader,
  createSpinner,
  createHoverCard,
  createDialogHeader,
  createDialogHeaderActionButton,
  createDialogCloseButton,
  type TextFieldSettings,
  type TextAreaSettings,
  type MultiSelectSettings,
  type TagInputSettings,
  type RadioGroupSettings,
  type SliderSettings,
  type RangeSliderSettings,
  type SplitButtonSettings,
  type SplitToggleSettings,
  type ToolFlyoutSettings,
  type ToastSettings,
  type IconSettings,
  type ScrollAreaSettings,
  type HorizontalOverflowSettings,
  type HintSettings,
  type LoaderSettings,
  type SpinnerSettings,
  type HoverCardSettings,
  type DialogHeaderSettings,
  type DialogButtonSettings,
} from '../dom/controls';
import { settingsComponent } from './settingsComponent';
export const TextField = settingsComponent<TextFieldSettings>('TextField', createTextField);
export const TextArea = settingsComponent<TextAreaSettings>('TextArea', createTextArea);
export const MultiSelect = settingsComponent<MultiSelectSettings>('MultiSelect', createMultiSelect);
export const TagInput = settingsComponent<TagInputSettings>('TagInput', createTagInput);
export const RadioGroup = settingsComponent<RadioGroupSettings>('RadioGroup', createRadioGroup);
export const Slider = settingsComponent<SliderSettings>('Slider', createSlider);
export const RangeSlider = settingsComponent<RangeSliderSettings>('RangeSlider', createRangeSlider);
export const SplitButton = settingsComponent<SplitButtonSettings>('SplitButton', createSplitButton);
export const SplitToggle = settingsComponent<SplitToggleSettings>('SplitToggle', createSplitToggle);
export const ToolFlyout = settingsComponent<ToolFlyoutSettings>('ToolFlyout', createToolFlyout);
export const Toast = settingsComponent<ToastSettings>('Toast', createToast);
export const Icon = settingsComponent<IconSettings>('Icon', createIcon);
export const ScrollArea = settingsComponent<ScrollAreaSettings>(
  'ScrollArea',
  createScrollArea,
);
export { ScrollArea as ScrollContainer };
export const HorizontalOverflowScroller = settingsComponent<HorizontalOverflowSettings>(
  'HorizontalOverflowScroller',
  createHorizontalOverflowScroller,
);
export const HintMessage = settingsComponent<HintSettings>('HintMessage', createHintMessage);
export const PanelHintMessage = settingsComponent<HintSettings>('PanelHintMessage', createPanelHintMessage);
export const SlimLoader = settingsComponent<LoaderSettings>('SlimLoader', createSlimLoader);
export const Spinner = settingsComponent<SpinnerSettings>('Spinner', createSpinner);
export const HoverCard = settingsComponent<HoverCardSettings>('HoverCard', createHoverCard);
export const DialogHeader = settingsComponent<DialogHeaderSettings>('DialogHeader', createDialogHeader);
export const DialogHeaderActionButton = settingsComponent<DialogButtonSettings>(
  'DialogHeaderActionButton',
  createDialogHeaderActionButton,
);
export const DialogCloseButton = settingsComponent<DialogButtonSettings>(
  'DialogCloseButton',
  createDialogCloseButton,
);
export { DialogHeaderActionButton as HeaderActionButton, DialogCloseButton as CloseButton };

export const Tooltip = settingsComponent<TooltipSettings>('Tooltip', createTooltip);
