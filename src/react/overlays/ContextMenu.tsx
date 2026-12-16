/** Renders context menu in React and forwards close events to the caller. */

import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { mapMenuIcons } from '../controls/menuIcons';
import { openContextMenu, type ContextMenuEntry } from '../../dom/contextMenu';
import { useLocale } from '../localization';
import type { SurfaceElevation } from '../../dom/surfaceElevation';
export type ContextMenuItem = ContextMenuEntry<ReactNode>;
interface Props {
  x: number;
  y: number;
  items: ContextMenuItem[];
  label?: string;
  onClose(): void;
  parentOnClose?(): void;
  maxHeight?: number;
  elevation?: SurfaceElevation;
  anchorElement?: HTMLElement | null;
}
export function ContextMenu({ x, y, items, label, onClose, parentOnClose, maxHeight, elevation, anchorElement }: Props) {
  const { t } = useLocale();
  const doc = anchorElement?.ownerDocument ?? (typeof document === 'undefined' ? undefined : document);
  const view = useRef<ReturnType<typeof openContextMenu> | null>(null);
  const close = useRef(onClose);
  close.current = parentOnClose ?? onClose;
  const mapped = useMemo(() => mapMenuIcons(items, doc), [items, doc]);
  useLayoutEffect(
    () => () => {
      view.current?.dispose();
      view.current = null;
    },
    [doc, anchorElement],
  );
  useLayoutEffect(() => {
    if (!doc) return;
    const anchor =
      anchorElement ??
      (doc.elementFromPoint?.(x, y) as HTMLElement | null) ??
      (doc.activeElement as HTMLElement | null) ??
      doc.body;
    const settings = { x, y, items: mapped.items, label, maxHeight, elevation, t, onClose: () => close.current() };
    if (view.current) view.current.update(settings);
    else view.current = openContextMenu(anchor, settings);
  }, [doc, anchorElement, x, y, mapped, label, maxHeight, elevation, t]);
  return <>{mapped.portals}</>;
}
