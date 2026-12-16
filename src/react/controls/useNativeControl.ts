/** Mounts a browser control from a React ref, updates its settings, and disposes it on unmount. */

import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { bindControl, type ControlFactory } from '../../dom/control';

export function useControlBinding<E extends HTMLElement, S>(attach: ControlFactory<S, E>) {
  const binding = useMemo(() => bindControl(attach), [attach]);
  useLayoutEffect(() => binding.dispose, [binding]);
  return binding;
}

export function useNativeControl<E extends HTMLElement, S>(
  attach: ControlFactory<S, E>,
  settings: S,
  target?: RefObject<E | null>,
) {
  const local = useRef<E>(null);
  const ref = target ?? local;
  const binding = useControlBinding(attach);
  useLayoutEffect(() => binding.render(ref.current, settings));
  return ref;
}
