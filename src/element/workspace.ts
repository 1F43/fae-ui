/** Registers browser controls such as text field, text area, multi select as custom elements with lifecycle cleanup. */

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
import { defineControl } from './defineControl';
export interface TextFieldElement extends HTMLElement {
  settings?: TextFieldSettings;
}
export function defineTextField(name = 'ui-text-field', doc?: Document) {
  defineControl(name, createTextField, doc);
}
export interface TextAreaElement extends HTMLElement {
  settings?: TextAreaSettings;
}
export function defineTextArea(name = 'ui-text-area', doc?: Document) {
  defineControl(name, createTextArea, doc);
}
export interface MultiSelectElement extends HTMLElement {
  settings?: MultiSelectSettings;
}
export function defineMultiSelect(name = 'ui-multi-select', doc?: Document) {
  defineControl(name, createMultiSelect, doc);
}
export interface TagInputElement extends HTMLElement {
  settings?: TagInputSettings;
}
export function defineTagInput(name = 'ui-tag-input', doc?: Document) {
  defineControl(name, createTagInput, doc);
}
export interface RadioGroupElement extends HTMLElement {
  settings?: RadioGroupSettings;
}
export function defineRadioGroup(name = 'ui-radio-group', doc?: Document) {
  defineControl(name, createRadioGroup, doc);
}
export interface SliderElement extends HTMLElement {
  settings?: SliderSettings;
}
export function defineSlider(name = 'ui-slider', doc?: Document) {
  defineControl(name, createSlider, doc);
}
export interface RangeSliderElement extends HTMLElement {
  settings?: RangeSliderSettings;
}
export function defineRangeSlider(name = 'ui-range-slider', doc?: Document) {
  defineControl(name, createRangeSlider, doc);
}
export interface SplitButtonElement extends HTMLElement {
  settings?: SplitButtonSettings;
}
export function defineSplitButton(name = 'ui-split-button', doc?: Document) {
  defineControl(name, createSplitButton, doc);
}
export interface SplitToggleElement extends HTMLElement {
  settings?: SplitToggleSettings;
}
export function defineSplitToggle(name = 'ui-split-toggle', doc?: Document) {
  defineControl(name, createSplitToggle, doc);
}
export interface ToolFlyoutElement extends HTMLElement {
  settings?: ToolFlyoutSettings;
}
export function defineToolFlyout(name = 'ui-tool-flyout', doc?: Document) {
  defineControl(name, createToolFlyout, doc);
}
export interface ToastElement extends HTMLElement {
  settings?: ToastSettings;
}
export function defineToast(name = 'ui-toast', doc?: Document) {
  defineControl(name, createToast, doc);
}
export interface IconElement extends HTMLElement {
  settings?: IconSettings;
}
export function defineIcon(name = 'ui-icon', doc?: Document) {
  defineControl(name, createIcon, doc);
}
export interface ScrollAreaElement extends HTMLElement {
  settings?: ScrollAreaSettings;
}
export function defineScrollArea(name = 'ui-scroll-area', doc?: Document) {
  defineControl(name, createScrollArea, doc);
}
export type { ScrollAreaElement as ScrollContainerElement };
export function defineScrollContainer(name = 'ui-scroll-container', doc?: Document) {
  defineScrollArea(name, doc);
}
export interface HorizontalOverflowScrollerElement extends HTMLElement {
  settings?: HorizontalOverflowSettings;
}
export function defineHorizontalOverflowScroller(name = 'ui-horizontal-overflow-scroller', doc?: Document) {
  defineControl(name, createHorizontalOverflowScroller, doc);
}
export interface HintMessageElement extends HTMLElement {
  settings?: HintSettings;
}
export function defineHintMessage(name = 'ui-hint-message', doc?: Document) {
  defineControl(name, createHintMessage, doc);
}
export interface PanelHintMessageElement extends HTMLElement {
  settings?: HintSettings;
}
export function definePanelHintMessage(name = 'ui-panel-hint-message', doc?: Document) {
  defineControl(name, createPanelHintMessage, doc);
}
export interface SlimLoaderElement extends HTMLElement {
  settings?: LoaderSettings;
}
export function defineSlimLoader(name = 'ui-slim-loader', doc?: Document) {
  defineControl(name, createSlimLoader, doc);
}
export interface SpinnerElement extends HTMLElement {
  settings?: SpinnerSettings;
}
export function defineSpinner(name = 'ui-spinner', doc?: Document) {
  defineControl(name, createSpinner, doc);
}
export interface HoverCardElement extends HTMLElement {
  settings?: HoverCardSettings;
}
export function defineHoverCard(name = 'ui-hover-card', doc?: Document) {
  defineControl(name, createHoverCard, doc);
}
export interface DialogHeaderElement extends HTMLElement {
  settings?: DialogHeaderSettings;
}
export function defineDialogHeader(name = 'ui-dialog-header', doc?: Document) {
  defineControl(name, createDialogHeader, doc);
}
export interface DialogHeaderActionButtonElement extends HTMLElement {
  settings?: DialogButtonSettings;
}
export function defineDialogHeaderActionButton(name = 'ui-dialog-header-action-button', doc?: Document) {
  defineControl(name, createDialogHeaderActionButton, doc);
}
export interface DialogCloseButtonElement extends HTMLElement {
  settings?: DialogButtonSettings;
}
export function defineDialogCloseButton(name = 'ui-dialog-close-button', doc?: Document) {
  defineControl(name, createDialogCloseButton, doc);
}
export function defineHeaderActionButton(name = 'ui-header-action-button', doc?: Document) {
  defineDialogHeaderActionButton(name, doc);
}
export function defineCloseButton(name = 'ui-close-button', doc?: Document) {
  defineDialogCloseButton(name, doc);
}

export interface TooltipElement extends HTMLElement {
  settings?: TooltipSettings;
}
export function defineTooltip(name = 'ui-tooltip', doc?: Document) {
  defineControl(name, createTooltip, doc);
}
