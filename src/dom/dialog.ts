/** Re-exports prompt through a single module for consumers. */

export type { DialogSettings, PromptSettings, ConfirmationSettings, TextInputSettings, SheetOptions } from './dialog/settings';
export { mountDialog, createDialog, showDialog, createSheet, type SheetSettings } from './dialog/dialog';
export { createConfirmationDialog, createTextInputDialog, showConfirmationDialog, showTextInputDialog } from './dialog/prompt';
