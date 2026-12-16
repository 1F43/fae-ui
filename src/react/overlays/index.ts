/** Re-exports context menu, confirmation dialog, and dialog chrome through a single module for consumers. */

import '../../theme.css';

export { ContextMenu, type ContextMenuItem } from './ContextMenu';
export { ConfirmationDialog, type ConfirmationDialogProps } from './ConfirmationDialog';
export { DialogCloseButton, DialogHeader, DialogHeaderActionButton } from './DialogChrome';
export { DialogCloseButton as CloseButton, DialogHeaderActionButton as HeaderActionButton } from './DialogChrome';
export { Tooltip, TooltipProvider, type TooltipProps, type TooltipContentProps, type TooltipOverflowRegionProps } from './Tooltip';
export { HoverCard, type HoverCardProps } from './HoverCard';
export { Flyout, type FlyoutProps } from './Flyout';
export type { DialogFrameProps } from './DialogFrame';
export { Dialog, type DialogProps } from './Dialog';
export { PreviewTrigger, Sheet, type PreviewTriggerProps, type SheetProps } from './collectionOverlays';
export { hasOpenDialogs } from '@fae-suite/core/dialog';
export {
  TRANSIENT_OVERLAY_BACKDROP_Z_INDEX,
  TRANSIENT_OVERLAY_Z_INDEX,
  allocateModalLayer,
} from '../../dom/overlayLayers';
export { TextInputDialog, type TextInputDialogProps } from './TextInputDialog';

export { normalizeContextMenuItems } from '../../dom/normalizeContextMenuItems';

export { containsWithPortals, usePortalScope } from './usePortalScope';

export { Toast, type ToastProps } from './Toast';
