/** Renders a native button with the standard control class and forwards its ref and HTML props. */

import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { useActionButton } from './useActionButton';

export interface ToolbarButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> {
  pressed?: boolean;
}

function toolbar(kind: 'toolbar' | 'toggle') {
  return forwardRef<HTMLButtonElement, ToolbarButtonProps>(function ToolbarAction(
    { pressed, className, disabled, type, 'aria-label': label, ...props }, ref,
  ) {
    const button = useActionButton(kind, { active: pressed, className, disabled, type, label }, ref);
    return <button {...props} ref={button} disabled={disabled} type={type ?? 'button'} aria-label={label} />;
  });
}

export const ToolbarButton = toolbar('toolbar');
export const ToggleButton = toolbar('toggle');
