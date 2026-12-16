/** Checks that file tree adapters updates a mounted Vue tree and rejects late results from the previous source. */

import { waitFor, within } from '@testing-library/react';
import { createApp, h, nextTick, shallowRef } from 'vue';
import { expect, it, vi } from 'vitest';
import type { FileTreeNode, FileTreeSettings } from '../dom';
import { defineFileTree, type FileTreeElement } from '../element';
import { FileTree } from '../vue';

const root = { id: 'root', label: 'Root', folder: true };

function deferredLoad() {
  let complete!: (nodes: readonly FileTreeNode[]) => void;
  const load = vi.fn((_node: FileTreeNode, _signal: AbortSignal) => new Promise<readonly FileTreeNode[]>(resolve => {
    complete = resolve;
  }));
  return { load, finish: (label: string) => complete([{ id: label, label }]) };
}

function settings(loadChildren: FileTreeSettings['loadChildren']): FileTreeSettings {
  return { nodes: [root], ariaLabel: 'Files', defaultExpandedIds: ['root'], loadChildren };
}

it('updates a mounted Vue tree and rejects late results from the previous source', async () => {
  const original = deferredLoad();
  const replacement = deferredLoad();
  const current = shallowRef(settings(original.load));
  const host = document.body.appendChild(document.createElement('div'));
  const app = createApp({ render: () => h(FileTree, { settings: current.value }) });
  app.mount(host);
  const view = within(host);
  try {
    await waitFor(() => expect(original.load).toHaveBeenCalledTimes(1));
    const tree = view.getByRole('tree', { name: 'Files' });
    current.value = { ...current.value, loadKey: 'replacement', loadChildren: replacement.load };
    await nextTick();
    await waitFor(() => expect(replacement.load).toHaveBeenCalledTimes(1));
    expect(original.load.mock.calls[0][1].aborted).toBe(true);
    expect(view.getByRole('tree', { name: 'Files' })).toBe(tree);

    replacement.finish('Current file');
    await view.findByRole('treeitem', { name: 'Current file' });
    original.finish('Obsolete file');
    await Promise.resolve();
    expect(view.getByRole('treeitem', { name: 'Current file' })).toBeInTheDocument();
    expect(view.queryByRole('treeitem', { name: 'Obsolete file' })).toBeNull();
  } finally {
    app.unmount();
    host.remove();
  }
});

it('upgrades a configured tree element, cancels work on disconnect, and starts fresh on reconnect', async () => {
  const first = deferredLoad();
  const second = deferredLoad();
  const load = vi.fn<NonNullable<FileTreeSettings['loadChildren']>>().mockImplementationOnce(first.load)
    .mockImplementationOnce(second.load);
  const tag = 'test-lazy-file-tree';
  const host = document.createElement(tag) as FileTreeElement;
  host.settings = settings(load);
  document.body.append(host);
  const view = within(host);
  try {
    defineFileTree(tag);
    await waitFor(() => expect(first.load).toHaveBeenCalledTimes(1));
    expect(view.getByRole('treeitem', { name: 'Root' })).toHaveAttribute('aria-expanded', 'true');

    host.remove();
    expect(first.load.mock.calls[0][1].aborted).toBe(true);
    expect(host).toBeEmptyDOMElement();
    document.body.append(host);
    await waitFor(() => expect(second.load).toHaveBeenCalledTimes(1));
    first.finish('Disconnected file');
    second.finish('Reconnected file');
    await view.findByRole('treeitem', { name: 'Reconnected file' });
    expect(view.queryByRole('treeitem', { name: 'Disconnected file' })).toBeNull();
    expect(load).toHaveBeenCalledTimes(2);
  } finally {
    host.remove();
  }
});
