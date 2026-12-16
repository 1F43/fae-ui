/** Connects React content to the DOM slots provided by browser controls. */

import { useLayoutEffect, useReducer, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

export function useContentSlots<K extends string>(root: RefObject<HTMLElement | null>, keys: readonly K[]) {
  const [slots, setSlots] = useState<Partial<Record<K, HTMLElement>>>({});
  useLayoutEffect(() => {
    if (!root.current) return;
    const hosts: Partial<Record<K, HTMLElement>> = {};
    for (const key of keys) {
      const host = root.current.ownerDocument.createElement('span');
      host.style.display = 'contents';
      hosts[key] = host;
    }
    setSlots(hosts);
  }, [root, keys]);
  return slots;
}

export type ContentSlot = (key: string, node: ReactNode) => string | HTMLElement | undefined;

export function usePortalSlots() {
  const slots = useRef(new Map<string, HTMLElement>());
  const [, redraw] = useReducer((n: number) => n + 1, 0);

  function sync(doc: Document, update: (slot: ContentSlot, host: (key: string) => HTMLElement) => void) {
    const used = new Set<string>();
    let changed = false;
    function host(key: string) {
      used.add(key);
      let node = slots.current.get(key);
      if (!node || node.ownerDocument !== doc) {
        node = doc.createElement('span');
        node.style.display = 'contents';
        slots.current.set(key, node);
        changed = true;
      }
      return node;
    }
    update((key, node) => {
      if (typeof node === 'string') return node;
      if (node != null && typeof node !== 'boolean') return host(key);
    }, host);
    for (const key of slots.current.keys()) if (!used.has(key)) {
      slots.current.delete(key);
      changed = true;
    }
    if (changed) redraw();
  }

  function portal(key: string, node: ReactNode) {
    const host = slots.current.get(key);
    return host && node != null ? createPortal(node, host, key) : null;
  }

  return { sync, portal, get: (key: string) => slots.current.get(key) };
}
