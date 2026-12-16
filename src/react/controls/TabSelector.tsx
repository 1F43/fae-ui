/** Mounts the browser tab selector in React and forwards panel and on change. */

import { useControllableValue } from '../useControllableValue';
import type { ReactNode } from 'react';
import { NativeChoices } from './NativeChoices';
import { activeTabValue, attachTabSelector, type TabSelectorItem, type TabSelectorOptions } from '../../dom/tabSelector';
import { useLocale } from '../localization';
import '../../styles/HorizontalOverflowScroller.css';

export interface TabSelectorOption<T extends string> extends Omit<TabSelectorItem, 'value' | 'label' | 'panel'> {
  value: T;
  label: ReactNode;
  panel?: ReactNode;
}

export interface TabSelectorProps<T extends string> extends Omit<TabSelectorOptions, 'value' | 'options' | 'onChange' | 'localeScope'> {
  value: T;
  options: readonly TabSelectorOption<T>[];
  onChange: (value: T) => void;
}

export interface TabsProps<T extends string> extends Omit<TabSelectorProps<T>, 'value' | 'onChange'> {
  value?: T;
  defaultValue?: T;
  onChange?(value: T): void;
}

export function Tabs<T extends string>({ value, defaultValue, onChange, ...props }: TabsProps<T>) {
  const [selected, setSelected] = useControllableValue(value, defaultValue);
  const key = activeTabValue(props.options, selected);
  return (
    <TabSelector
      {...props}
      value={key ?? '' as T}
      appearance={props.appearance ?? 'line'}
      onChange={next => { setSelected(next); onChange?.(next); }}
    />
  );
}

export function TabSelector<T extends string>(props: TabSelectorProps<T>) {
  const { t } = useLocale();
  return (
    <NativeChoices
      attach={attachTabSelector}
      settings={{
        ...props,
        leftOverflowLabel: props.leftOverflowLabel ?? t('Scroll tabs left'),
        rightOverflowLabel: props.rightOverflowLabel ?? t('Scroll tabs right'),
        onChange: (value) => props.onChange(value as T),
      }}
    />
  );
}
