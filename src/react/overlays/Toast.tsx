/** Mounts the browser toast in React and forwards icon and accessory. */

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { attachToast, type ToastSettings } from '../../dom/toast';
export interface ToastProps extends Omit<ToastSettings, 'icon' | 'accessory'> {
  icon?: ReactNode;
  accessory?: ReactNode;
}
export function Toast({ icon, accessory, ...settings }: ToastProps) {
  const host = useRef<HTMLDivElement>(null),
    view = useRef<ReturnType<typeof attachToast> | null>(null);
  const [slots, setSlots] = useState<{ icon: HTMLElement; accessory: HTMLElement }>();
  useLayoutEffect(() => {
    const doc = host.current!.ownerDocument;
    setSlots({ icon: doc.createElement('span'), accessory: doc.createElement('span') });
    return () => {
      view.current?.dispose();
      view.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    if (!slots) return;
    const next = {
      ...settings,
      icon: icon ? slots.icon : undefined,
      accessory: accessory ? slots.accessory : undefined,
    };
    if (view.current) view.current.update(next);
    else view.current = attachToast(host.current!, next, slots);
  });
  return (
    <>
      <div ref={host} />
      {slots && icon && createPortal(icon, slots.icon)}
      {slots && accessory && createPortal(accessory, slots.accessory)}
    </>
  );
}
