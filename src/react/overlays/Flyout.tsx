/** Mounts the browser flyout in React and forwards anchor ref and content ref. */

import { useControllableValue } from '../useControllableValue';
import { useId, useImperativeHandle, useLayoutEffect, useRef, type HTMLAttributes, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { attachOverlayScope, overlayHost } from '@fae-suite/core/overlay';
import { bindFlyout, type FlyoutOptions } from '../../dom/flyout';
import { transientBackdropLayer, transientOverlayLayer } from '../../dom/overlayLayers';
import { useOverlayPresence } from './useOverlayPresence';

export interface FlyoutProps extends FlyoutOptions, HTMLAttributes<HTMLDivElement> {
  label?: string;
  anchorRef?: RefObject<HTMLElement | null>;
  contentRef?: RefObject<HTMLDivElement | null>;
  ownerDocument?: Document;
  host?: HTMLElement;
  backdrop?: boolean | (HTMLAttributes<HTMLDivElement> & { 'data-testid'?: string });
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
  onClose?(): void;
  children: ReactNode;
}

export function Flyout({
  label, anchorRef, contentRef, ownerDocument, host: portalHost, anchorRect, side, align, offset, matchWidth,
  closeOnEscape, closeOnOutside, backdrop, open, defaultOpen = false, onOpenChange, onClose,
  children, className, style, id, ...attrs
}: FlyoutProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const anchor = anchorRef ?? trigger;
  const generated = useId();
  const panelId = id ?? generated;
  const [visible, setVisible] = useControllableValue(open, defaultOpen);
  const { ref, present, exiting } = useOverlayPresence(visible, 'ui-popup-collapse');
  const backdropElement = useRef<HTMLDivElement>(null);
  const change = (next: boolean) => {
    setVisible(next);
    onOpenChange?.(next);
    if (!next) onClose?.();
  };
  const options = { anchorRect, side, align, offset, matchWidth, closeOnEscape, closeOnOutside: !backdrop && closeOnOutside };
  const latest = useRef({ options, change });
  latest.current = { options, change };
  const binding = useRef<ReturnType<typeof bindFlyout> | null>(null);
  const doc = portalHost?.ownerDocument ?? ownerDocument ?? anchor.current?.ownerDocument ?? (typeof document === 'undefined' ? undefined : document);
  const host = present ? portalHost ?? (anchor.current ? overlayHost(anchor.current) : doc?.body) : undefined;
  useImperativeHandle<HTMLDivElement | null, HTMLDivElement | null>(
    contentRef, () => visible ? ref.current : null, [host, visible, ref],
  );
  useLayoutEffect(() => {
    const panel = ref.current;
    const origin = anchor.current ?? doc?.body;
    if (!visible || !panel || !origin) return;
    const view = bindFlyout(origin, panel, () => latest.current.options, () => latest.current.change(false));
    binding.current = view;
    if (!panel.contains(doc?.activeElement ?? null) && (origin === trigger.current || origin === doc?.activeElement))
      panel.focus({ preventScroll: true });
    return () => {
      view.dispose();
      binding.current = null;
    };
  }, [visible, anchor, doc, host, ref]);
  useLayoutEffect(() => {
    binding.current?.position();
  }, [anchorRect, side, align, offset, matchWidth, style?.width]);
  const retained = useRef(children);
  if (visible) retained.current = children;
  else if (!present) retained.current = null;
  const mask = typeof backdrop === 'object' ? backdrop : {};
  const hasBackdrop = visible && Boolean(backdrop);
  useLayoutEffect(() => {
    const origin = anchor.current ?? doc?.body;
    const element = backdropElement.current;
    if (origin && element) return attachOverlayScope(origin, element);
  }, [anchor, doc, hasBackdrop, host]);
  return <>
    {!anchorRef && label && <button ref={trigger} type="button" className="ui-standard-button"
      aria-haspopup="dialog" aria-expanded={visible} aria-controls={visible ? panelId : undefined}
      onClick={() => change(!visible)}>{label}</button>}
    {present && host && createPortal(<>
      {hasBackdrop && <div {...mask} ref={backdropElement} className={['ui-flyout-backdrop', mask.className].filter(Boolean).join(' ')}
        style={{ zIndex: transientBackdropLayer, ...mask.style }}
        onClick={event => {
          mask.onClick?.(event);
          if (!event.defaultPrevented && closeOnOutside !== false) change(false);
        }} />}
      <div role="dialog" tabIndex={-1} aria-label={label} {...attrs} id={panelId} ref={ref}
        className={['ui-flyout', className].filter(Boolean).join(' ')}
        style={{ zIndex: transientOverlayLayer, ...style }}
        data-exiting={exiting} aria-hidden={!visible || undefined} inert={!visible || undefined}>
        {retained.current}
      </div>
    </>, host)}
  </>;
}
