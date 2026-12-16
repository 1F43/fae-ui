/** Mounts the browser collection controls in React and connects it to the component lifecycle. */

import { useRef, type ReactNode } from 'react';
import {
  createAutocomplete, createCheckboxGroup, createMeter, createProgressList, createTagGroup, createTokenField,
  type AutocompleteSettings, type CheckboxGroupSettings, type MeterSettings, type ProgressListSettings,
  type TagGroupSettings, type TokenFieldSettings, type FormSettings, type LinkSettings, type MenuSettings,
} from '../../dom';
import { attachForm } from '../../dom/form';
import { attachLink } from '../../dom/link';
import { attachMenu } from '../../dom/menu';
import { useNativeControl } from './useNativeControl';
import { useSlot } from './nativeSlots';
import { useLocale } from '../localization';
export type {
  ActionMenuItem, AutocompleteItem, CheckboxGroupItem, ProgressListItem,
  TagGroupItem, TokenFieldSegment, TokenFieldSuggestion,
} from '../../dom';

export type AutocompleteProps = AutocompleteSettings;
export type CheckboxGroupProps = CheckboxGroupSettings;
export type MeterProps = MeterSettings;
export type ProgressListProps = ProgressListSettings;
export type TagGroupProps = TagGroupSettings;
export type TokenFieldProps = TokenFieldSettings;
export type LinkProps = Omit<LinkSettings, 'label'> & { children: ReactNode };
export type FormProps = Omit<FormSettings, 'content'> & { children?: ReactNode };
export type MenuProps = Omit<MenuSettings, 'label'> & { label: ReactNode };

export function Autocomplete(props: AutocompleteProps) {
  const { t } = useLocale();
  const ref = useNativeControl<HTMLDivElement, AutocompleteProps>(createAutocomplete, { ...props, t: props.t ?? t });
  return <div ref={ref} />;
}

export function CheckboxGroup(props: CheckboxGroupProps) {
  const { t } = useLocale();
  const ref = useNativeControl<HTMLDivElement, CheckboxGroupProps>(createCheckboxGroup, { ...props, t: props.t ?? t });
  return <div ref={ref} />;
}

export function Meter(props: MeterProps) {
  const { locale } = useLocale();
  const ref = useNativeControl<HTMLDivElement, MeterProps>(createMeter, { ...props, locale: props.locale ?? locale });
  return <div ref={ref} />;
}

export function ProgressList(props: ProgressListProps) {
  const { t } = useLocale();
  const ref = useNativeControl<HTMLDivElement, ProgressListProps>(createProgressList, { ...props, t: props.t ?? t });
  return <div ref={ref} />;
}

export function TagGroup(props: TagGroupProps) {
  const { t } = useLocale();
  const ref = useNativeControl<HTMLDivElement, TagGroupProps>(createTagGroup, { ...props, t: props.t ?? t });
  return <div ref={ref} />;
}

export function TokenField(props: TokenFieldProps) {
  const ref = useNativeControl<HTMLDivElement, TokenFieldProps>(createTokenField, props);
  return <div ref={ref} />;
}

export function Form({ children, ...props }: FormProps) {
  const slot = useSlot();
  const host = useRef<HTMLFormElement>(null);
  useNativeControl(attachForm, { ...props, content: slot.node ?? undefined }, host);
  return <><form ref={el => { host.current = el; slot.ref(el); }} />{slot.render(children)}</>;
}

export function Link({ children, ...props }: LinkProps) {
  const slot = useSlot();
  const host = useRef<HTMLAnchorElement>(null);
  const label = typeof children === 'string' ? children : slot.node ?? '';
  useNativeControl(attachLink, { ...props, label }, host);
  return <><a ref={el => { host.current = el; slot.ref(el); }} />{typeof children !== 'string' && slot.render(children)}</>;
}

export function Menu({ label, ...props }: MenuProps) {
  const { t } = useLocale();
  const slot = useSlot();
  const host = useRef<HTMLButtonElement>(null);
  const content = typeof label === 'string' ? label : slot.node ?? '';
  useNativeControl(attachMenu, { ...props, t: props.t ?? t, label: content }, host);
  return <><button ref={el => { host.current = el; slot.ref(el); }} />{typeof label !== 'string' && slot.render(label)}</>;
}
