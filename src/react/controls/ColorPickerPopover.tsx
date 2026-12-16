/** Mounts the browser color picker popover in React and forwards anchor and footer. */

import { useControlBinding } from './useNativeControl';
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { createColorPickerPopover, type ColorPopoverSettings } from '../../dom/colorPicker';
import { useLocale } from '../localization';
import '../../styles/ColorPicker.css';

export interface ColorPickerPopoverProps extends Omit<ColorPopoverSettings, 'anchor' | 'footer' | 't'> {
  anchor: RefObject<HTMLElement | null> | { x: number; y: number };
  footer?: ReactNode;
}
export function ColorPickerPopover(props: ColorPickerPopoverProps) {
  const { t } = useLocale();
  const marker = useRef<HTMLSpanElement>(null);
  const binding = useControlBinding(createColorPickerPopover);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const anchor = 'current' in props.anchor ? (props.anchor.current ?? marker.current!) : props.anchor;
    let footer = slot;
    if (props.footer != null && !footer) {
      footer = marker.current!.ownerDocument.createElement('div');
      footer.style.display = 'contents';
      setSlot(footer);
    }
    const options = { ...props, t, anchor, footer: props.footer == null ? undefined : footer! };
    binding.render(marker.current, options);
  }, [binding, props, slot, t]);
  return (
    <>
      <span ref={marker} hidden />
      {slot && createPortal(props.footer, slot)}
    </>
  );
}
