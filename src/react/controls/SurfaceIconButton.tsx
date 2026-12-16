/** Renders surface icon button in React and forwards mouse down and click events to the caller. */

import { RemoveIcon as iconShape } from '../../dom/icons/controls';
import { renderIcon } from '../visual/renderIcon';
import { consumeSurfaceAction } from '../../dom/actionButton';
import { useActionButton } from './useActionButton';
import React, { type ButtonHTMLAttributes, type ReactNode } from 'react';

export interface SurfaceIconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: string;
  children: ReactNode;
}

/** The app-wide compact surface icon button used by chart pane controls and similar actions. */
export function SurfaceIconButton({
  label,
  className = '',
  disabled = false,
  onMouseDown,
  onClick,
  children,
  ...props
}: SurfaceIconButtonProps) {
  const ref = useActionButton('surface', { label, className, disabled });
  return (
    <button
      {...props}
      ref={ref}
      type="button"
      onMouseDown={(event) => {
        consumeSurfaceAction(event);
        onMouseDown?.(event);
      }}
      onClick={(event) => {
        consumeSurfaceAction(event);
        if (!disabled) onClick?.(event);
      }}
    >
      {children}
    </button>
  );
}

export function RemoveIcon() { return renderIcon(iconShape()); }
