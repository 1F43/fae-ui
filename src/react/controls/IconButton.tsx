/** Renders a native button with the standard control class and forwards its ref and HTML props. */

import { forwardRef, type ButtonHTMLAttributes, type ForwardedRef, type ReactElement } from 'react';
import type { IconName } from '../../dom/icon';
import { buttonIcon, iconButtonClass, type IconButtonSettings } from '../../dom/iconButton';
import { renderIcon } from '../visual/renderIcon';
import { useActionButton } from './useActionButton';
import '../../styles/Tooltip.css';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-pressed' | 'aria-label'> {
  label: string;
  icon: IconName | ReactElement;
  tooltip?: string;
  variant?: IconButtonSettings['variant'];
}

export interface IconToggleButtonProps extends IconButtonProps {
  active: boolean;
  activeIcon?: IconName | ReactElement;
}

function IconAction(
  { icon, activeIcon, active, variant, label, tooltip, className, disabled, type = 'button', ...props }:
    IconButtonProps & Pick<Partial<IconToggleButtonProps>, 'active' | 'activeIcon'>,
  ref: ForwardedRef<HTMLButtonElement>,
) {
  const glyph = active ? activeIcon ?? icon : icon;
  const button = useActionButton('toolbar', {
    label, tooltip, active, className: iconButtonClass(variant, className), disabled, type,
  }, ref);
  return (
    <button {...props} ref={button} type={type} disabled={disabled} aria-label={label} aria-pressed={active}>
      {typeof glyph === 'string' ? renderIcon(buttonIcon(glyph, active === false)) : glyph}
    </button>
  );
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(IconAction);
export const IconToggleButton = forwardRef<HTMLButtonElement, IconToggleButtonProps>(IconAction);
