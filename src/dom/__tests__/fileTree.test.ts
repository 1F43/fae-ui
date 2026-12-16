/** Checks that file tree preserves the branch and the active descendant across filtering and controlled updates. */

import { fireEvent, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { createFileTree, type FileTreeSettings } from '..';

const nodes = [
  { id: 'src', label: 'src', children: [
    { id: 'app', label: 'app.ts' },
    { id: 'locked', label: 'locked.ts', disabled: true },
    { id: 'main', label: 'main.ts' },
  ] },
  { id: 'readme', label: 'README.md' },
];
const host = document.createElement('div');
const view = within(host);
const row = (name: string) => view.getByRole('treeitem', { name });
let control: ReturnType<typeof createFileTree>;
function mount(props: Partial<FileTreeSettings>) {
  document.body.append(host);
  const settings = { ariaLabel: 'Project', nodes, ...props };
  control = createFileTree(host, settings);
  return settings;
}
afterEach(() => { control.dispose(); host.remove(); });

it('preserves the branch and the active descendant across filtering and controlled updates', () => {
  const onExpandedChange = vi.fn();
  const settings = mount({ search: true, expandedIds: new Set(), onExpandedChange });
  const src = row('src');
  fireEvent.click(src);
  expect(onExpandedChange).toHaveBeenCalledWith(new Set(['src']), nodes[0]);
  expect(src).toHaveAttribute('aria-expanded', 'false');
  const input = view.getByRole('searchbox');
  fireEvent.input(input, { target: { value: 'MAIN' } });
  expect(row('main.ts')).toHaveAttribute('aria-level', '2');
  expect(view.getAllByRole('treeitem')).toHaveLength(2);
  fireEvent.input(input, { target: { value: '' } });
  expect(row('src')).toBe(src);
  expect(src).toHaveAttribute('aria-expanded', 'false');
  control.update({ ...settings, expandedIds: new Set(['src']) });
  fireEvent.click(row('main.ts'));
  control.update(settings);
  expect(view.getByRole('tree')).toHaveAttribute('aria-activedescendant', src.id);
});

it('supports range selection, disabled items, type ahead, opening and inline editing', () => {
  const onSelectionChange = vi.fn(), onRename = vi.fn(), onOpen = vi.fn();
  mount({ selectionMode: 'multiple', defaultExpandAll: true, onSelectionChange, onRename, onOpen });
  const tree = view.getByRole('tree');
  fireEvent.click(row('app.ts'));
  fireEvent.keyDown(tree, { key: 'ArrowDown', shiftKey: true });
  expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(['app', 'main']));
  fireEvent.keyDown(tree, { key: 'r' });
  fireEvent.keyDown(tree, { key: 'Enter' });
  expect(onOpen).toHaveBeenCalledWith(nodes[1]);
  fireEvent.keyDown(tree, { key: 'F2' });
  const input = view.getByRole('textbox', { name: 'Rename' });
  fireEvent.input(input, { target: { value: 'Notes.md' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onRename).toHaveBeenCalledWith(nodes[1], 'Notes.md');
  expect(tree).toHaveFocus();
});

it('keeps virtual rows bounded and exposes keyboard targets outside the current window', () => {
  mount({ nodes: Array.from({ length: 2000 }, (_, i) => ({ id: String(i), label: 'File ' + i })) });
  const tree = view.getByRole('tree');
  fireEvent.keyDown(tree, { key: 'End' });
  expect(tree).toHaveAttribute('aria-activedescendant', row('File 1999').id);
  expect(row('File 1999')).toHaveAttribute('aria-setsize', '2000');
  expect(view.getAllByRole('treeitem').length).toBeLessThan(25);
});

it('keeps closing rows inert until the fold finishes and cancels stale exits on reopen', () => {
  const animations: Animation[] = [];
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'animate');
  Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value() {
    const animation = { cancel: vi.fn() } as unknown as Animation;
    animations.push(animation);
    return animation;
  } });
  try {
    const settings = mount({ rowHeight: 30, defaultExpandAll: true });
    const first = row('app.ts');
    fireEvent.click(row('src'));
    expect(first.inert).toBe(true);
    expect(first).toHaveAttribute('aria-hidden', 'true');
    expect(host).toContainElement(first);
    const exit = animations[0];
    fireEvent.click(row('src'));
    expect(exit.cancel).toHaveBeenCalled();
    exit.onfinish?.call(exit, {} as AnimationPlaybackEvent);
    expect(row('app.ts')).toBeVisible();
    const next = animations.length;
    fireEvent.click(row('src'));
    const finalExit = animations[next];
    finalExit.onfinish?.call(finalExit, {} as AnimationPlaybackEvent);
    expect(host).not.toHaveTextContent('app.ts');
    control.update({ ...settings, animate: false });
    const count = animations.length;
    fireEvent.click(row('src'));
    fireEvent.click(row('src'));
    expect(animations).toHaveLength(count);
    expect(host).not.toHaveTextContent('app.ts');
  } finally {
    if (original) Object.defineProperty(HTMLElement.prototype, 'animate', original);
    else Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  }
});

it('refreshes expanded folders when the source changes and retries a failed load on reopen', async () => {
  const failure = new Error('Unavailable');
  const onLoadError = vi.fn();
  const loadChildren = vi.fn().mockResolvedValueOnce(nodes).mockRejectedValueOnce(failure)
    .mockResolvedValueOnce([{ id: 'new', label: 'new.ts' }]);
  const settings = mount({ nodes: [{ id: 'root', label: 'root', folder: true }],
    defaultExpandedIds: ['root'], loadKey: 1, loadChildren, onLoadError });
  await view.findByRole('treeitem', { name: 'README.md' });
  control.update({ ...settings, loadKey: 2 });
  expect(view.queryByText('README.md')).toBeNull();
  await Promise.resolve();
  await Promise.resolve();
  expect(onLoadError).toHaveBeenCalledWith(settings.nodes[0], failure);
  fireEvent.click(row('root'));
  fireEvent.click(row('root'));
  await view.findByRole('treeitem', { name: 'new.ts' });
  expect(loadChildren).toHaveBeenCalledTimes(3);
});

it('cancels lazy work on collapse and disposal and ignores late replies', async () => {
  const signals: AbortSignal[] = [];
  let resolve!: (items: typeof nodes) => void;
  mount({ nodes: [{ id: 'root', label: 'root', folder: true }],
    loadChildren: (_, signal) => new Promise<typeof nodes>(done => { signals.push(signal); resolve = done; }) });
  fireEvent.click(row('root'));
  await Promise.resolve();
  fireEvent.click(row('root'));
  expect(signals[0].aborted).toBe(true);
  resolve(nodes);
  await Promise.resolve();
  fireEvent.click(row('root'));
  await Promise.resolve();
  expect(view.getAllByRole('treeitem')).toHaveLength(1);
  control.dispose();
  expect(signals[1].aborted).toBe(true);
  expect(host).toBeEmptyDOMElement();
});

it('releases selection at the accepted keys and extends without disabled nodes', () => {
  const settings = mount({ selectionMode: 'multiple', defaultExpandAll: true, selectedIds: new Set(['readme']) });
  fireEvent.click(row('app.ts'));
  control.update({ ...settings, selectedIds: undefined });
  expect(row('README.md')).toHaveAttribute('aria-selected', 'true');
  fireEvent.click(row('app.ts'), { ctrlKey: true });
  fireEvent.click(row('main.ts'), { ctrlKey: true, shiftKey: true });
  for (const label of ['README.md', 'main.ts', 'app.ts']) expect(row(label)).toHaveAttribute('aria-selected', 'true');
  expect(row('locked.ts')).not.toHaveAttribute('aria-selected', 'true');
});
