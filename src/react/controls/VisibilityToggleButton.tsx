/** Renders visibility toggle button in React and forwards click events to the caller. */

import { VisibilityIcon as iconShape } from '../../dom/icons/actions';
import { renderIcon } from '../visual/renderIcon';
import { useActionButton } from './useActionButton';
import type { ButtonHTMLAttributes, MouseEventHandler } from 'react';
import { useLocale } from '../localization';

export interface VisibilityToggleButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'children' | 'onClick'> {
  visible: boolean;
  label?: string;
  tooltip?: string;
  iconSize?: number;
  onClick: MouseEventHandler<HTMLButtonElement>;
}

/**
 * Shared compact visibility control used anywhere an eye icon toggles whether
 * chart content is rendered.
 */
export function VisibilityToggleButton({
  visible,
  label,
  iconSize,
  tooltip,
  title,
  className = '',
  onClick,
  ...props
}: VisibilityToggleButtonProps) {
  const { t } = useLocale();
  const ref = useActionButton('visibility', {
    active: visible,
    label: label ?? t(visible ? 'Hide' : 'Show'),
    iconSize,
    tooltip: tooltip ?? title,
    className,
    disabled: props.disabled,
  });
  return <button {...props} type="button" ref={ref} onClick={onClick} />;
}

export function VisibilityIcon(props: Parameters<typeof iconShape>[0]) { return renderIcon(iconShape(props)); }
