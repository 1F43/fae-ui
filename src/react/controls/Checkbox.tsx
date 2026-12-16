/** Mounts the browser checkbox in React and connects it to the component lifecycle. */

import { useLayoutEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { attachCheckbox, type CheckboxSettings } from '../../dom/checkbox';
import { useNativeControl } from './useNativeControl';

export interface CheckboxProps extends Omit<CheckboxSettings, 'label'> {
  label?: ReactNode;
}

export function Checkbox({ label, ...settings }: CheckboxProps) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const custom = label != null && typeof label !== 'string' && typeof label !== 'boolean';
  const ref = useNativeControl<HTMLLabelElement, CheckboxSettings>(attachCheckbox, {
    ...settings,
    label: typeof label === 'string' ? label : (custom && slot) || undefined,
  });
  useLayoutEffect(() => {
    if (custom && !slot && ref.current) {
      const el = ref.current.ownerDocument.createElement('span');
      el.style.display = 'contents';
      setSlot(el);
    }
  }, [custom, slot, ref]);
  return (
    <>
      <label ref={ref} />
      {slot && custom && createPortal(label, slot)}
    </>
  );
}
