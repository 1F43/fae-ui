/** Renders dialog in React and forwards close events to the caller. */

import { useCallback, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { mountDialog, type DialogSettings, type SheetOptions } from '../../dom/dialog';
import { DialogFrame, type DialogFrameProps } from './DialogFrame';
import { useLocale } from '../localization';
import type { SurfaceElevation } from '../../dom/surfaceElevation';

export interface DialogProps {
  anchorElement?: HTMLElement;
  title: ReactNode;
  children: ReactNode;
  className?: string;
  elevation?: SurfaceElevation;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  shouldCloseOnInteractOutside?(element: Element): boolean;
  open?: boolean;
  animate?: boolean;
  variant?: 'default' | 'confirmation';
  initialFocusRef?: RefObject<HTMLElement | null>;
  initialFocus?(): HTMLElement | null;
  restoreFocus?: boolean | (() => boolean | HTMLElement | null);
  onClose: () => void;
}
const portalContent = () => {};
export function Dialog(props: DialogProps | DialogFrameProps) {
  if ('layout' in props) return <DialogFrame {...props} />;
  return <DialogSurface {...props} />;
}

export function DialogSurface({ anchorElement, title, children, initialFocusRef, initialFocus, ...props }: DialogProps & { sheet?: SheetOptions }) {
  const { t } = useLocale();
  const doc = anchorElement?.ownerDocument ?? (typeof document === 'undefined' ? undefined : document);
  const slots = useMemo(() => doc && { title: doc.createElement('h2'), content: doc.createElement('div') }, [doc]);
  const settings: DialogSettings = {
    ...props,
    t,
    title: '',
    initialFocus: () => initialFocus?.() ?? initialFocusRef?.current ?? null,
    mountContent: portalContent,
  };
  const latest = useRef(settings);
  latest.current = settings;
  const view = useRef<ReturnType<typeof mountDialog> | null>(null);
  const mount = useCallback(
    (origin: HTMLSpanElement | null) => {
      if (origin && slots)
        view.current = mountDialog(anchorElement ?? origin, latest.current, !anchorElement, slots);
      else {
        view.current?.dispose();
        view.current = null;
      }
    },
    [slots, anchorElement],
  );
  useLayoutEffect(() => {
    view.current?.update(settings);
  }, [settings]);
  return (
    <>
      <span className="ui-dialog-origin" ref={mount} />
      {slots && createPortal(title, slots.title)}
      {slots && createPortal(children, slots.content)}
    </>
  );
}
