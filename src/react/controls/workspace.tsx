/** Mounts the browser workspace in React and forwards icon. */

import { useMemo, type ReactNode } from 'react';
import { mapMenuIcons } from './menuIcons';
import type { ContextMenuEntry } from '../../dom/contextMenu';
import { useLocale } from '../localization';
import { useNativeControl } from './useNativeControl';
import {
  createTextField,
  createTextArea,
  createMultiSelect,
  createTagInput,
  createRadioGroup,
  createSlider,
  createRangeSlider,
  createToolFlyout,
  createIcon,
  type TextFieldSettings,
  type TextAreaSettings,
  type MultiSelectSettings,
  type TagInputSettings,
  type RadioGroupSettings,
  type SliderSettings,
  type RangeSliderSettings,
  type ToolFlyoutSettings,
  type IconSettings,
} from '../../dom';
export function TextField(settings: TextFieldSettings) {
  const ref = useNativeControl<HTMLDivElement, TextFieldSettings>(createTextField, settings);
  return <div ref={ref} />;
}
export function TextArea(settings: TextAreaSettings) {
  const ref = useNativeControl<HTMLDivElement, TextAreaSettings>(createTextArea, settings);
  return <div ref={ref} />;
}
export function MultiSelect(settings: MultiSelectSettings) {
  const { t } = useLocale();
  const ref = useNativeControl<HTMLDivElement, MultiSelectSettings>(createMultiSelect, { ...settings, t: settings.t ?? t });
  return <div ref={ref} />;
}
export function TagInput(settings: TagInputSettings) {
  const { t } = useLocale();
  const ref = useNativeControl<HTMLDivElement, TagInputSettings>(createTagInput, { ...settings, t: settings.t ?? t });
  return <div ref={ref} />;
}
export function RadioGroup(settings: RadioGroupSettings) {
  const ref = useNativeControl<HTMLDivElement, RadioGroupSettings>(createRadioGroup, settings);
  return <div ref={ref} />;
}
export function Slider(settings: SliderSettings) {
  const ref = useNativeControl<HTMLDivElement, SliderSettings>(createSlider, settings);
  return <div ref={ref} />;
}
export function RangeSlider(settings: RangeSliderSettings) {
  const ref = useNativeControl<HTMLDivElement, RangeSliderSettings>(createRangeSlider, settings);
  return <div ref={ref} />;
}
export interface ToolFlyoutProps extends Omit<ToolFlyoutSettings, 'icon' | 'items'> {
  icon?: Node | ReactNode;
  items: readonly ContextMenuEntry<Node | ReactNode>[];
}
export function ToolFlyout({ icon, items, ...settings }: ToolFlyoutProps) {
  const doc = typeof document === 'undefined' ? undefined : document;
  const mapped = useMemo(() => mapMenuIcons(items, doc, icon), [items, doc, icon]);
  const ref = useNativeControl<HTMLDivElement, ToolFlyoutSettings>(createToolFlyout, { ...settings, icon: mapped.icon, items: mapped.items });
  return <div ref={ref}>{mapped.portals}</div>;
}
export const SplitToggle: (props: ToolFlyoutProps & { active: boolean }) => ReturnType<typeof ToolFlyout> = ToolFlyout;
export const SplitButton: (props: ToolFlyoutProps & { active?: never }) => ReturnType<typeof ToolFlyout> = ToolFlyout;
export function Icon(settings: IconSettings) {
  const ref = useNativeControl<HTMLDivElement, IconSettings>(createIcon, settings);
  return <div ref={ref} />;
}
