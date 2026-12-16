/** Loads file-tree children when requested so collapsed branches can defer fetching. */

import type { FileTreeNode, FileTreeRow, FileTreeSettings } from './model';

export function createFileTreeLoader(
  win: Window & typeof globalThis,
  read: () => FileTreeSettings,
  refresh: () => void,
) {
  const pending = new Map<FileTreeNode, AbortController>();
  let failed = new WeakSet<FileTreeNode>();
  let loaded = new WeakMap<FileTreeNode, readonly FileTreeNode[]>();
  const children = (node: FileTreeNode) => node.children ?? loaded.get(node);

  function reset() {
    for (const controller of pending.values()) controller.abort();
    pending.clear();
    failed = new WeakSet();
    loaded = new WeakMap();
  }

  async function request(node: FileTreeNode, load: NonNullable<FileTreeSettings['loadChildren']>) {
    const controller = new win.AbortController();
    const { signal } = controller;
    pending.set(node, controller);
    await Promise.resolve();
    if (signal.aborted) return;
    try {
      const result = await load(node, signal);
      if (signal.aborted) return;
      loaded.set(node, result);
    } catch (error) {
      if (signal.aborted) return;
      pending.delete(node);
      failed.add(node);
      refresh();
      read().onLoadError?.(node, error);
      return;
    }
    pending.delete(node);
    refresh();
  }

  function sync(rows: ReadonlyMap<string, FileTreeRow>, scan: boolean) {
    const { loadChildren, disabled } = read();
    for (const [node, controller] of pending) {
      const row = rows.get(node.id);
      if (row?.node !== node || !row.expanded || disabled || node.disabled || children(node) || !loadChildren) {
        controller.abort();
        pending.delete(node);
      }
    }
    if (!loadChildren || disabled || !scan) return;
    for (const { node, expanded } of rows.values()) {
      if (!expanded) failed.delete(node);
      else if (!node.disabled && !children(node) && !pending.has(node) && !failed.has(node))
        void request(node, loadChildren);
    }
  }

  return {
    children, reset, sync,
    loading: (node: FileTreeNode) => pending.has(node),
    failed: (node: FileTreeNode) => failed.has(node),
  };
}
