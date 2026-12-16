/** Connects React content to the slot hosts used by browser controls. */

import { useCallback, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export function useSlot() {
  const [node, setNode] = useState<HTMLSpanElement | null>(null);
  const ref = useCallback((host: HTMLElement | null) => {
    if (host)
      setNode((previous) => {
        if (previous?.ownerDocument === host.ownerDocument) return previous;
        const slot = host.ownerDocument.createElement('span');
        slot.style.display = 'contents';
        return slot;
      });
  }, []);
  return { node, ref, render: (children: ReactNode) => (node ? createPortal(children, node) : null) };
}
