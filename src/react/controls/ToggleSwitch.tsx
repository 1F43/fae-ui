/** Mounts the browser toggle switch in React and forwards on click. */

import type { ButtonHTMLAttributes } from 'react';
import { attachToggleSwitch, type ToggleSwitchSettings } from '../../dom/checkbox';
import { useNativeControl } from './useNativeControl';

export interface ToggleSwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'name' | 'value'>,
    Omit<ToggleSwitchSettings, 'disabled'> {}
export function ToggleSwitch({
  label,
  checked,
  disabled,
  name,
  value,
  onChange,
  onClick: _click,
  ...props
}: ToggleSwitchProps) {
  const ref = useNativeControl(attachToggleSwitch, {
    label: label ?? props['aria-label'],
    checked,
    disabled,
    name,
    value,
    onChange,
  });
  return <button {...props} ref={ref} type="button" />;
}
