/** Renders a native button with the standard control class and forwards its ref and HTML props. */

import { forwardRef, type ButtonHTMLAttributes } from 'react';

export const StandardButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(
  function StandardButton({ type = 'button', className, ...props }, ref) {
    return <button {...props} ref={ref} type={type} className={['ui-standard-button', className].filter(Boolean).join(' ')} />;
  },
);
