/** Synchronizes a value with React props while supporting local state for uncontrolled callers. */

import { ControllableValue } from '@fae-suite/core/state';
import { useLayoutEffect, useReducer, useState } from 'react';

export function useControllableValue<T>(value: T | undefined, initial: T) {
  const [state] = useState(() => new ControllableValue(initial));
  const [, redraw] = useReducer((revision: number) => revision + 1, 0);
  useLayoutEffect(() => { state.sync(value); }, [state, value]);
  return [value === undefined ? state.value : value, (next: T) => {
    if (state.set(next)) redraw();
  }] as const;
}
