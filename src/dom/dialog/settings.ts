/** Defines dialog settings fields for title, class name, and elevation. */

import type { LocaleScope } from '@fae-suite/core/locale';
import { type Messages, type Translator } from '../../localization/locale';
import type { SurfaceElevation } from '../surfaceElevation';

export interface DialogOptions {
  title: string | Node;
  className?: string;
  elevation?: SurfaceElevation;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  shouldCloseOnInteractOutside?(element: Element): boolean;
  animate?: boolean;
  initialFocus?(): HTMLElement | null;
  restoreFocus?: boolean | (() => boolean | HTMLElement | null);
  localeScope?: LocaleScope;
  messages?: Messages;
  t?: Translator;
  onClose?(): void;
}
export interface DialogSettings extends DialogOptions {
  mountContent(host: HTMLElement): void | (() => void);
  variant?: 'default' | 'confirmation';
  open?: boolean;
  sheet?: SheetOptions;
}
export interface SheetOptions {
  position?: 'top' | 'right' | 'bottom' | 'left' | 'start' | 'end' | 'center';
  swipeDirection?: Exclude<SheetOptions['position'], 'center'> | 'horizontal' | 'vertical';
  snapPoints?: readonly (number | `${number}%`)[];
  snapIndex?: number;
  defaultSnapIndex?: number;
  onSnapChange?(index: number): void;
  swipeToClose?: boolean;
  preventDismissal?: boolean;
}
export interface PromptSettings extends Omit<DialogOptions, 'title'> {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
  type?: 'info' | 'warning' | 'danger';
  onCancel?(): void;
}
export interface ConfirmationSettings extends PromptSettings {
  onConfirm?(): void;
}
export interface TextInputSettings extends PromptSettings {
  value?: string;
  inputLabel?: string;
  placeholder?: string;
  surface?: 'primary' | 'secondary';
  onConfirm?(value: string): void;
}
