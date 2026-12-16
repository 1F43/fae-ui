/** Mounts the browser filter chips in React and forwards ARIA label. */

import { NativeChoices } from './NativeChoices';
import { attachFilterChips, type ChoiceOption, type ChoiceSettings } from '../../dom/choices';
import type { ReactNode } from 'react';

export interface FilterChipOption<T extends string> extends Omit<ChoiceOption<T>, 'label'> {
  label: ReactNode;
}

export interface FilterChipsProps<T extends string> extends Omit<ChoiceSettings<T>, 'options'> {
  options: readonly FilterChipOption<T>[];
  ariaLabel: string;
}

export function FilterChips<T extends string>(props: FilterChipsProps<T>) {
  return (
    <NativeChoices
      attach={attachFilterChips}
      settings={{ ...props, onChange: (value) => props.onChange(value as T) }}
    />
  );
}
