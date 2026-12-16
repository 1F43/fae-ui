/** Defines icon, custom icon, and disabled for hamburger button. */

import { useActionButton } from './useActionButton';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface HamburgerButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: ReactNode;
}

export function HamburgerButton({ icon, className = '', children, ...props }: HamburgerButtonProps) {
  const ref = useActionButton('hamburger', {
    className,
    customIcon: icon != null,
    type: props.type,
    disabled: props.disabled,
    label: props['aria-label'],
  });
  return (
    <button {...props} type={props.type ?? 'button'} ref={ref}>
      {icon}
      {children}
    </button>
  );
}
