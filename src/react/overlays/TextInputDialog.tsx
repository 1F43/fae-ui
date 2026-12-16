/** Renders text input dialog in React and forwards confirm and cancel events to the caller. */

import { useLocale } from '../localization';
import { createTextInputDialog } from '../../dom/dialog';
import { usePrompt } from './usePrompt';
import type { SurfaceElevation } from '../../dom/surfaceElevation';

export interface TextInputDialogProps {
  title: string;
  message: string;
  defaultValue?: string;
  inputLabel?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
  surface?: 'primary' | 'secondary';
  elevation?: SurfaceElevation;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

export function TextInputDialog(props: TextInputDialogProps) {
  const { t } = useLocale();
  const ref = usePrompt(createTextInputDialog, { ...props, t, value: props.defaultValue });
  return <span className="ui-dialog-origin" ref={ref} />;
}
