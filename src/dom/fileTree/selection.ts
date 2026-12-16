/** Caches checked and mixed checkbox states for file tree branches and invalidates them when children change. */

import type { FileTreeNode } from './model';

export function createFileTreeSelection(
  nodes: () => readonly FileTreeNode[],
  selection: () => ReadonlySet<string>,
  children: (node: FileTreeNode) => readonly FileTreeNode[] | undefined,
  cascade: () => boolean,
  eligible: (node: FileTreeNode) => boolean,
) {
  const mixedIds = new Set<string>();
  let countsFor: ReadonlySet<string> | undefined;
  const counts = new Map<string, [checked: number, total: number]>();
  function countSelection() {
    const ids = selection();
    if (!cascade()) { countsFor = undefined; counts.clear(); mixedIds.clear(); return; }
    if (countsFor === ids) return;
    countsFor = ids;
    mixedIds.clear();
    counts.clear();
    const stack = nodes().map(node => ({ node, leaving: false }));
    while (stack.length) {
      const { node, leaving } = stack.pop()!;
      const descendants = children(node);
      if (!leaving && descendants?.length && !node.disabled) {
        stack.push({ node, leaving: true });
        for (const child of descendants) stack.push({ node: child, leaving: false });
      } else {
        let checked = 0, total = Number(eligible(node));
        if (leaving) {
          total = 0;
          for (const child of descendants!) {
            const [picked, size] = counts.get(child.id)!;
            checked += picked;
            total += size;
          }
        } else if (total && ids.has(node.id)) checked = 1;
        counts.set(node.id, [checked, total]);
        if (checked && checked < total) mixedIds.add(node.id);
      }
    }
  }
  function checked(id: string) {
    const state = counts.get(id);
    return state && state[1] ? state[0] === state[1] : selection().has(id);
  }
  return { countSelection, checked, mixedIds, invalidate() { countsFor = undefined; } };
}
