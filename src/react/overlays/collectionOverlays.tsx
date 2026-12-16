/** Mounts the browser collection overlays in React and forwards trigger and children. */

import { useControllableValue } from '../useControllableValue';
import { useRef, type ReactNode } from 'react';
import { attachPreviewTrigger, type PreviewTriggerSettings } from '../../dom/previewTrigger';
import type { SheetOptions } from '../../dom/dialog';
import { useNativeControl } from '../controls/useNativeControl';
import { useSlot } from '../controls/nativeSlots';
import { DialogSurface, type DialogProps } from './Dialog';

export interface PreviewTriggerProps extends Omit<PreviewTriggerSettings, 'trigger' | 'content'> {
  trigger: ReactNode;
  children: ReactNode;
}
export function PreviewTrigger({ trigger, children, ...props }: PreviewTriggerProps) {
  const anchor = useSlot();
  const popup = useSlot();
  const host = useRef<HTMLSpanElement>(null);
  const ref = useNativeControl(attachPreviewTrigger, {
    ...props, trigger: anchor.node ?? undefined, content: popup.node ?? '',
  }, host);
  return (
    <>
      <span ref={el => {
        ref.current = el;
        anchor.ref(el);
        popup.ref(el);
      }} />
      {anchor.render(trigger)}
      {popup.render(children)}
    </>
  );
}

export type SheetProps = Omit<DialogProps, 'variant' | 'onClose'> & SheetOptions & {
  defaultOpen?: boolean;
  onClose?(): void;
  onOpenChange?(open: boolean): void;
};

export function Sheet({
  open, defaultOpen = true, onClose, onOpenChange,
  position, swipeDirection, snapPoints, snapIndex, defaultSnapIndex, onSnapChange, swipeToClose, preventDismissal,
  ...props
}: SheetProps) {
  const [visible, setVisible] = useControllableValue(open, defaultOpen);
  return <DialogSurface {...props}
    variant="default" open={visible}
    sheet={{ position, swipeDirection, snapPoints, snapIndex, defaultSnapIndex, onSnapChange, swipeToClose, preventDismissal }}
    onClose={() => {
      setVisible(false);
      onClose?.();
      onOpenChange?.(false);
    }}
  />;
}
