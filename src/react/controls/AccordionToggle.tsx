/** Renders a native button with the standard control class and forwards its ref and HTML props. */

import React, { forwardRef, type ButtonHTMLAttributes } from 'react';
import { useActionButton } from './useActionButton';

export interface AccordionToggleProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  open: boolean;
}

/** Shared low-chrome trigger for inline accordion sections. */
export const AccordionToggle = forwardRef<HTMLButtonElement, AccordionToggleProps>(function AccordionToggle(
  { open, className = '', children, type = 'button', ...props },
  ref,
) {
  const classes = React.Children.count(children) ? className : ['app-accordion-toggle--icon', className].join(' ').trim();
  const button = useActionButton(
    'accordion',
    { active: open, className: classes, type, disabled: props.disabled, label: props['aria-label'] },
    ref,
  );
  return (
    <button {...props} ref={button} type={type}>
      {children}
    </button>
  );
});
