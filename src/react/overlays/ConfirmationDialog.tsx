/** Renders confirmation dialog in React and forwards confirm and cancel events to the caller. */

import { useLocale } from '../localization';
import { createConfirmationDialog } from '../../dom/dialog';
import { usePrompt } from './usePrompt';
import type { SurfaceElevation } from '../../dom/surfaceElevation';

export interface ConfirmationDialogProps {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
  elevation?: SurfaceElevation;
  onConfirm: () => void;
  onCancel: () => void;
  type?: 'info' | 'warning' | 'danger';
}

export function ConfirmationDialog(props: ConfirmationDialogProps) {
  const { t } = useLocale();
  const ref = usePrompt(createConfirmationDialog, { ...props, t });
  return <span className="ui-dialog-origin" ref={ref} />;
}
