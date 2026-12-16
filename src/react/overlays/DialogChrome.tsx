/** Mounts the browser dialog chrome in React and forwards title and title icon. */

import { forwardRef, useImperativeHandle, type ReactNode } from 'react';
import {
  attachDialogCloseButton,
  attachDialogHeaderActionButton,
  attachDialogHeader,
} from '../../dom/dialogChrome';
import { useNativeControl } from '../controls/useNativeControl';
import { useSlot } from '../controls/nativeSlots';
import { useLocale } from '../localization';
export function DialogCloseButton({ onClick, label }: { onClick: () => void; label?: string }) {
  const { t } = useLocale();
  const ref = useNativeControl(attachDialogCloseButton, { onClick, label: label ?? t('Close dialog') });
  return <button ref={ref} />;
}
export const DialogHeaderActionButton = forwardRef<
  HTMLButtonElement,
  { onClick: () => void; label: string; children: ReactNode }
>(function DialogHeaderActionButton({ onClick, label, children }, external) {
  const slot = useSlot();
  const ref = useNativeControl(attachDialogHeaderActionButton, { onClick, label, content: slot.node ?? '' });
  useImperativeHandle(external, () => ref.current!);
  return (
    <>
      <button
        ref={(el) => {
          ref.current = el;
          slot.ref(el);
        }}
      />
      {slot.render(children)}
    </>
  );
});
export function DialogHeader({
  title,
  titleIcon,
  actions,
  onClose,
  closeLabel,
}: {
  title: ReactNode;
  titleIcon?: ReactNode;
  actions?: ReactNode;
  onClose: () => void;
  closeLabel?: string;
}) {
  const { t } = useLocale(),
    text = useSlot(),
    icon = useSlot(),
    buttons = useSlot();
  const ref = useNativeControl(attachDialogHeader, {
    title: text.node ?? '',
    titleIcon: titleIcon ? (icon.node ?? undefined) : undefined,
    actions: buttons.node ?? undefined,
    onClose,
    closeLabel: closeLabel ?? t('Close dialog'),
  });
  return (
    <>
      <div
        ref={(el) => {
          ref.current = el;
          text.ref(el);
          icon.ref(el);
          buttons.ref(el);
        }}
      />
      {text.render(title)}
      {icon.render(titleIcon)}
      {buttons.render(actions)}
    </>
  );
}
