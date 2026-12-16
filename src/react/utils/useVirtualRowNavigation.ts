/** Scrolls and moves focus to virtual rows as the user navigates with the keyboard. */

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent, RefObject } from 'react';

interface Range { startIndex: number; endIndex: number; overscan: number; count: number }
interface RowVirtualizer {
  scrollToIndex: (index: number, options?: { align?: 'auto' }) => void;
  getVirtualItems: () => readonly { index: number }[];
}

/** Row navigation shares the virtualizer's identities and leaves editor keys alone. */
export function useVirtualRowNavigation(
  keys: readonly string[],
  viewportRef: RefObject<HTMLDivElement | null>,
  navigableKeys: readonly string[] = keys,
) {
  const [focusedKey, setFocusedKey] = useState<string>();
  const [pendingKey, setPendingKey] = useState<string>();
  const virtualizerRef = useRef<RowVirtualizer | null>(null);
  const indexes = useMemo(() => new Map(keys.map((key, index) => [key, index])), [keys]);
  const navigationIndexes = useMemo(() => new Map(navigableKeys.map((key, index) => [key, index])), [navigableKeys]);
  const attachVirtualizer = useCallback((virtualizer: RowVirtualizer) => { virtualizerRef.current = virtualizer; }, []);

  const focusRow = useCallback((key: string) => {
    const row = viewportRef.current?.querySelector<HTMLElement>(
      `[data-grid-navigation-key="${key.replace(/["\\]/g, '\\$&')}"]`,
    );
    if (!row) return false;
    row.focus({ preventScroll: true });
    return true;
  }, [viewportRef]);

  useLayoutEffect(() => {
    if (!pendingKey) return;
    if (!indexes.has(pendingKey) || focusRow(pendingKey)) setPendingKey(undefined);
  });

  const rangeExtractor = useCallback((range: Range) => {
    const start = Math.max(0, range.startIndex - range.overscan);
    const end = Math.min(range.count - 1, range.endIndex + range.overscan);
    const included = new Set(Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index));
    const key = pendingKey ?? focusedKey;
    const position = key === undefined ? undefined : navigationIndexes.get(key);
    // Retain focus and adjacent tab stops while they are just outside the viewport.
    if (position !== undefined) for (const offset of [-1, 0, 1]) {
      const index = indexes.get(navigableKeys[position + offset]);
      if (index !== undefined && index < range.count) included.add(index);
    }
    return [...included].sort((a, b) => a - b);
  }, [focusedKey, indexes, navigableKeys, navigationIndexes, pendingKey]);

  const onFocusCapture = useCallback((event: FocusEvent<HTMLElement>) => {
    const row = (event.target as HTMLElement).closest<HTMLElement>('[data-grid-navigation-key]');
    if (row && viewportRef.current?.contains(row)) setFocusedKey(row.dataset.gridNavigationKey);
  }, [viewportRef]);

  const onKeyDown = useCallback((event: KeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || event.shiftKey) return;
    const target = event.target as HTMLElement;
    const key = target.dataset.gridNavigationKey;
    if (!key || !viewportRef.current?.contains(target)) return;
    const current = navigationIndexes.get(key);
    if (current === undefined) return;
    let next = current;
    const page = Math.max(1, (virtualizerRef.current?.getVirtualItems().length ?? 2) - 1);
    if (event.key === 'ArrowDown') next += 1;
    else if (event.key === 'ArrowUp') next -= 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = navigableKeys.length - 1;
    else if (event.key === 'PageDown') next += page;
    else if (event.key === 'PageUp') next -= page;
    else return;
    event.preventDefault();
    const nextKey = navigableKeys[Math.max(0, Math.min(navigableKeys.length - 1, next))];
    const index = indexes.get(nextKey);
    if (index === undefined) return;
    virtualizerRef.current?.scrollToIndex(index, { align: 'auto' });
    if (focusRow(nextKey)) setPendingKey(undefined);
    else setPendingKey(nextKey);
  }, [focusRow, indexes, navigableKeys, navigationIndexes, viewportRef]);

  return { attachVirtualizer, rangeExtractor, onFocusCapture, onKeyDown };
}
