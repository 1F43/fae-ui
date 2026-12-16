/** Mounts the browser toolbar dropdown in React and forwards icon and children. */

import { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { ToolbarDropdownSettings } from '../../dom/toolbarDropdown';
import { attachToolbarFlyout } from '../../dom/toolbarFlyout';
import type { ToolbarPanelSlots } from '../../dom/toolbarPanel';
import type { ContextMenuEntry } from '../../dom/contextMenu';
import { useNativeControl } from './useNativeControl';
import { mapMenuIcons } from './menuIcons';

export interface ToolbarDropdownProps extends Omit<ToolbarDropdownSettings, 'icon' | 'items'>,
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type' | 'disabled' | 'className'> {
  icon?: ReactNode | Node;
  items?: readonly ContextMenuEntry<Node | ReactNode>[];
  children?: ReactNode;
  footer?: ReactNode;
}

export const ToolbarDropdown = forwardRef<HTMLButtonElement, ToolbarDropdownProps>(function ToolbarDropdown(
  { label, icon, items, side, align, maxHeight, hideTitle, disabled, active, open, onOpenChange, popup, controls,
    className, triggerClassName, showTooltips, ownsEvent, toggleMode, arrowPosition, toggleLabel, pressed, defaultPressed,
    onPressedChange, children, footer, panelClassName, mountContent, ...props }, ref,
) {
  const button = useRef<HTMLButtonElement>(null);
  const owned = useRef(new WeakSet<Event>());
  const capture = (event: { nativeEvent: Event }) => owned.current.add(event.nativeEvent);
  const [slots, setSlots] = useState<ToolbarPanelSlots | null>(null);
  const mount = useCallback((next: ToolbarPanelSlots) => {
    setSlots(next);
    return () => setSlots(null);
  }, []);
  const mapped = useMemo(() => mapMenuIcons(items ?? [], typeof document === 'undefined' ? undefined : document, icon), [items, icon]);
  const root = useNativeControl<HTMLDivElement, ToolbarDropdownSettings>(attachToolbarFlyout, {
    label, icon: mapped.icon, items: items && mapped.items, side, align, maxHeight, hideTitle,
    disabled, active, open, onOpenChange, popup, controls, className, triggerClassName, showTooltips,
    toggleMode, arrowPosition, toggleLabel, pressed, defaultPressed, onPressedChange, panelClassName,
    ownsEvent: event => owned.current.has(event) || !!ownsEvent?.(event),
    mountContent: children != null ? mount : mountContent,
  });
  useImperativeHandle(ref, () => button.current!, []);
  return <div ref={root} onPointerDownCapture={capture} onFocusCapture={capture}>
    <button {...props} ref={button} type="button" />
    {mapped.portals}
    {slots && createPortal(children, slots.body)}
    {slots && footer != null && createPortal(footer, slots.footer)}
  </div>;
});
