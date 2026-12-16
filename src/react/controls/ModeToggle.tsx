/** Mounts the browser mode toggle in React and connects it to the component lifecycle. */

import { NativeChoices } from './NativeChoices';
import { attachModeToggle, type ChoiceOption, type ChoiceSettings } from '../../dom/choices';
import type { ReactNode } from 'react';

export interface ModeToggleOption<T extends string> extends Omit<ChoiceOption<T>, 'label' | 'tone'> {
  label: ReactNode;
}

export interface ModeToggleProps<T extends string> extends Omit<ChoiceSettings<T>, 'options'> {
  options: readonly ModeToggleOption<T>[];
}

export function ModeToggle<T extends string>(props: ModeToggleProps<T>) {
  return (
    <NativeChoices
      attach={attachModeToggle}
      settings={{ ...props, onChange: (value) => props.onChange(value as T) }}
    />
  );
}
