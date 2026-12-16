/** Normalizes context menu items. */

/** Preserve requested group boundaries, emitting one divider only between visible entries. */
export function normalizeContextMenuItems<T extends { separator?: boolean }>(items: readonly T[]): T[] {
  const normalized: T[] = [];
  let pendingSeparator: T | undefined;
  for (const item of items) {
    if (item.separator) {
      if (normalized.length > 0) pendingSeparator ??= item;
      continue;
    }
    if (pendingSeparator) normalized.push(pendingSeparator);
    normalized.push(item);
    pendingSeparator = undefined;
  }
  return normalized;
}
