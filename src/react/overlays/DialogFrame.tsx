/** Mounts the browser dialog frame in React and forwards layout and backdrop. */

import { useLayoutEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { attachDialog } from '@fae-suite/core/dialog';
import { containsOverlay } from '@fae-suite/core/overlay';
import { useOverlayPresence } from './useOverlayPresence';

export interface DialogFrameProps extends HTMLAttributes<HTMLDivElement> {
  layout: 'custom';
  host?: HTMLElement;
  backdrop?: HTMLAttributes<HTMLDivElement>;
  open?: boolean;
  animate?: boolean;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  onClose(): void;
  onEscape?(): void;
  onExited?(): void;
  children: ReactNode;
}

export function DialogFrame({
  layout, host, backdrop, open = true, animate = true, closeOnEscape = true, closeOnBackdrop = true,
  onClose, onEscape, onExited, className, children, ...attrs
}: DialogFrameProps) {
  const { ref, present, exiting } = useOverlayPresence(open, 'ui-dialog-exit');
  const wasPresent = useRef(present);
  useLayoutEffect(() => {
    const finished = wasPresent.current && !present;
    wasPresent.current = present;
    if (finished) onExited?.();
  }, [present, onExited]);
  const latest = useRef({ closeOnEscape, onClose: onEscape ?? onClose });
  latest.current = { closeOnEscape, onClose: onEscape ?? onClose };
  const target = host ?? (typeof document === 'undefined' ? undefined : document.body);
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const panel = ref.current;
    const view = attachDialog(panel, () => latest.current);
    const owner = panel.ownerDocument;
    const recordPortal = (event: FocusEvent) => {
      const target = event.composedPath()[0] as Node;
      if (!panel.contains(target) && containsOverlay(panel, target)) view.recordFocus(target);
    };
    owner.addEventListener('focusin', recordPortal);
    return () => {
      owner.removeEventListener('focusin', recordPortal);
      view.dispose();
    };
  }, [open, ref, target]);
  if (!present || !target) return null;
  return createPortal(
    <div {...backdrop} className={['app-dialog-backdrop', backdrop?.className].filter(Boolean).join(' ')}
      onMouseDown={event => {
        backdrop?.onMouseDown?.(event);
        if (open && closeOnBackdrop && !event.defaultPrevented && event.target === event.currentTarget) onClose();
      }}>
      <div {...attrs} ref={ref} role="dialog" aria-modal="true" tabIndex={-1}
        className={['app-dialog-panel', className].filter(Boolean).join(' ')}
        data-layout={layout} data-motion-disabled={animate ? undefined : ''} data-exiting={exiting}
        aria-hidden={!open || undefined} inert={!open || undefined}>
        {children}
      </div>
    </div>, target,
  );
}
