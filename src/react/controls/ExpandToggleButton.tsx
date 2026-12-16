/** Renders a native button with the standard control class and forwards its ref and HTML props. */

import { AddIcon as iconShape } from '../../dom/icons/controls';
import { renderIcon } from '../visual/renderIcon';
import { useActionButton } from './useActionButton';
import React, { forwardRef, type ButtonHTMLAttributes } from 'react';

export interface ExpandToggleButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  open?: boolean;
}

/** Shared trigger for controls that expand a popup, panel, menu, or other content. */
export const ExpandToggleButton = forwardRef<HTMLButtonElement, ExpandToggleButtonProps>(
  function ExpandToggleButton({ open = false, className = '', type = 'button', ...props }, ref) {
    const button = useActionButton(
      'expand',
      { active: open, customIcon: React.Children.count(props.children) > 0, className, type, disabled: props.disabled, label: props['aria-label'] },
      ref,
    );
    return (
      <button {...props} ref={button} type={type}>
        {props.children}
      </button>
    );
  },
);

export interface SquareAddButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  active?: boolean;
}

/** Shared square plus button used anywhere an item can be added from a compact surface. */
export const SquareAddButton = forwardRef<HTMLButtonElement, SquareAddButtonProps>(function SquareAddButton(
  { active = false, className = '', type = 'button', ...props },
  ref,
) {
  const button = useActionButton(
    'add',
    { active: active, className, type, disabled: props.disabled, label: props['aria-label'] },
    ref,
  );
  return <button {...props} ref={button} type={type}></button>;
});

export function AddIcon() { return renderIcon(iconShape()); }
