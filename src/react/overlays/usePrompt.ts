/** Connects the browser prompt dialog to React state and callbacks. */

import type { ControlFactory } from '../../dom/control';
import { useNativeControl } from '../controls/useNativeControl';

export function usePrompt<S>(create: ControlFactory<S>, settings: S) {
  return useNativeControl<HTMLSpanElement, S>(create, settings);
}
