/** Mounts a checkbox tree and propagates checked state across its branches. */

import { ControllableValue } from '@fae-suite/core/state';
import { attachActionButton } from './actionButton';
import { attachCheckbox } from './checkbox';
import { createCollapse } from './collapse';
import { mountElement } from './control';

export interface TreeNode {
  id: string;
  label: string | Node;
  children?: readonly TreeNode[];
  disabled?: boolean;
}

export interface CheckTreeSettings {
  nodes: readonly TreeNode[];
  selectedLeafIds: ReadonlySet<string>;
  onSelectionChange: (selectedLeafIds: ReadonlySet<string>) => void;
  ariaLabel: string;
  disabled?: boolean;
  maxSelected?: number;
  showCounts?: boolean;
  defaultExpandedIds?: readonly string[];
  initiallyExpandedIds?: readonly string[];
  expandedIds?: ReadonlySet<string>;
  onExpandedChange?(ids: ReadonlySet<string>, node: TreeNode): void;
  onFocusChange?(node: TreeNode): void;
  /** IDs visible after an application-owned search/filter; ancestors are retained automatically. */
  visibleIds?: ReadonlySet<string>;
  /** Whether toggling a parent affects every descendant or only visible descendants. */
  selectionScope?: 'all' | 'visible';
  className?: string;
}

function indexTree(nodes: readonly TreeNode[]) {
  const ids = new Set<string>();
  const leaves: string[] = [];
  const disabledLeaves = new Set<string>();
  const ranges = new Map<TreeNode, { start: number; end: number }>();
  const postorder: TreeNode[] = [];
  const stack = [...nodes].reverse().map((node) => ({ node, exit: false }));
  while (stack.length) {
    const { node, exit } = stack.pop()!;
    if (exit) {
      ranges.get(node)!.end = leaves.length;
      postorder.push(node);
      continue;
    }
    if (ids.has(node.id)) throw new Error('CheckTree node IDs must be unique');
    ids.add(node.id);
    ranges.set(node, { start: leaves.length, end: leaves.length });
    stack.push({ node, exit: true });
    if (node.children?.length) {
      for (let i = node.children.length - 1; i >= 0; i--) stack.push({ node: node.children[i], exit: false });
    } else {
      leaves.push(node.id);
      if (node.disabled) disabledLeaves.add(node.id);
    }
  }
  return { leaves, disabledLeaves, ranges, postorder };
}
function visibleTree(
  nodes: readonly TreeNode[],
  index: ReturnType<typeof indexTree>,
  visibleIds?: ReadonlySet<string>,
) {
  const visible = new Set<TreeNode>();
  const children = new Map<TreeNode, readonly TreeNode[]>();
  index.postorder.forEach((node) => {
    const retained = (node.children ?? []).filter((child) => visible.has(child));
    children.set(node, retained);
    if (!visibleIds || visibleIds.has(node.id) || retained.length) visible.add(node);
  });
  return { children, roots: nodes.filter((node) => visible.has(node)) };
}
function selectionCounts(
  index: ReturnType<typeof indexTree>,
  { selectedLeafIds, selectionScope, visibleIds }: CheckTreeSettings,
) {
  const selected = [0],
    eligible = [0];
  index.leaves.forEach((id) => {
    const include =
      !index.disabledLeaves.has(id) && (selectionScope !== 'visible' || !visibleIds || visibleIds.has(id));
    eligible.push(eligible[eligible.length - 1] + Number(include));
    selected.push(selected[selected.length - 1] + Number(include && selectedLeafIds.has(id)));
  });
  return { selected, eligible };
}
export function attachCheckTree(root: HTMLElement, initial: CheckTreeSettings) {
  const doc = root.ownerDocument;
  const expandedIds = new ControllableValue<ReadonlySet<string>>(
    new Set(initial.defaultExpandedIds ?? initial.initiallyExpandedIds),
  );
  expandedIds.sync(initial.expandedIds);
  const tree = doc.createElement('ul'),
    summary = doc.createElement('div');
  tree.className = 'app-check-tree__root';
  tree.setAttribute('role', 'tree');
  summary.className = 'app-check-tree__summary';
  summary.setAttribute('aria-live', 'polite');
  root.append(tree);
  let options = { ...initial };
  let index = indexTree(initial.nodes),
    visibility = visibleTree(initial.nodes, index, initial.visibleIds);
  let counts = selectionCounts(index, initial);
  function select(node: TreeNode, checked: boolean) {
    if (options.disabled || node.disabled) return;
    const { start, end } = index.ranges.get(node)!;
    const next = new Set(options.selectedLeafIds);
    for (let i = start; i < end; i++) {
      const id = index.leaves[i];
      if (
        index.disabledLeaves.has(id) ||
        (options.selectionScope === 'visible' && options.visibleIds && !options.visibleIds.has(id))
      )
        continue;
      if (checked) next.add(id);
      else next.delete(id);
    }
    if (options.maxSelected === undefined || next.size <= options.maxSelected) options.onSelectionChange(next);
  }
  function createEntry() {
    const li = doc.createElement('li'),
      row = doc.createElement('div'),
      branch = doc.createElement('ul');
    li.className = 'app-check-tree__item';
    li.setAttribute('role', 'treeitem');
    row.className = 'app-check-tree__row';
    li.append(row);
    branch.className = 'app-check-tree__branch';
    branch.setAttribute('role', 'group');
    const indent = doc.createElement('span'),
      toggle = doc.createElement('button'),
      label = doc.createElement('label'),
      count = doc.createElement('span');
    indent.className = 'app-check-tree__leaf-indent';
    indent.setAttribute('aria-hidden', 'true');
    toggle.type = 'button';
    count.className = 'app-check-tree__count';
    count.setAttribute('aria-hidden', 'true');
    row.append(label);
    const box = attachCheckbox(label, { checked: false, onChange() {} });
    let collapse: ReturnType<typeof createCollapse> | undefined;
    let mounted = false;
    function showBranch(open: boolean) {
      const settings = { open, content: branch, keepMounted: false, className: 'ui-disclosure' };
      if (collapse) collapse.update(settings);
      else collapse = createCollapse(li, settings, next => {
        const closing = mounted && !next;
        mounted = next;
        if (closing) paint();
      });
      return mounted;
    }
    return {
      li, row, branch, label, box, toggle, count, indent, showBranch, input: label.querySelector('input')!,
      disclosure: undefined as ReturnType<typeof attachActionButton> | undefined,
      dispose() {
        collapse?.dispose();
        this.disclosure?.dispose();
        box.dispose();
        li.remove();
      },
    };
  }
  const entries = new Map<string, ReturnType<typeof createEntry>>();
  interface FocusRow {
    node: TreeNode;
    entry: ReturnType<typeof createEntry>;
    index: number;
    parent?: FocusRow;
    branch: boolean;
    open: boolean;
  }
  let activeId: string | undefined;
  let focusRows: FocusRow[] = [];
  const focusById = new Map<string, FocusRow>();
  function expand(node: TreeNode, open: boolean) {
    if (options.disabled || node.disabled || options.visibleIds) return;
    const next = new Set(expandedIds.value);
    if (open) next.add(node.id);
    else next.delete(node.id);
    if (expandedIds.set(next)) paint();
    options.onExpandedChange?.(next, node);
  }
  function activate(row: FocusRow) {
    if (activeId === row.node.id) return;
    const previous = activeId === undefined ? undefined : focusById.get(activeId);
    if (previous) previous.entry.li.tabIndex = -1;
    activeId = row.node.id;
    row.entry.li.tabIndex = 0;
    options.onFocusChange?.(row.node);
  }
  function onFocus(event: FocusEvent) {
    const item = (event.target as HTMLElement).closest<HTMLElement>('.app-check-tree__item');
    const row = item && focusById.get(item.dataset.id!);
    if (row) activate(row);
  }
  tree.addEventListener('focusin', onFocus);
  tree.onkeydown = event => {
    if (event.defaultPrevented || options.disabled || activeId === undefined || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const row = focusById.get(activeId);
    if (!row) return;
    const rtl = doc.defaultView?.getComputedStyle(tree).direction === 'rtl';
    let target: FocusRow | undefined;
    if (event.key === 'ArrowDown') target = focusRows[row.index + 1];
    else if (event.key === 'ArrowUp') target = focusRows[row.index - 1];
    else if (event.key === 'Home') target = focusRows[0];
    else if (event.key === 'End') target = focusRows[focusRows.length - 1];
    else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      if (row.branch && !row.open) expand(row.node, true);
      else if (focusRows[row.index + 1]?.parent === row) target = focusRows[row.index + 1];
    } else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      if (row.branch && row.open && !options.visibleIds) expand(row.node, false);
      else target = row.parent;
    } else if (event.key === ' ' || event.key === 'Enter') {
      if (event.key === 'Enter' && row.branch) expand(row.node, !row.open);
      else if (!row.entry.input.disabled) select(row.node, !row.entry.input.checked);
    } else return;
    event.preventDefault();
    target?.entry.li.focus();
  };
  function paint() {
    const { visibleIds, selectedLeafIds, maxSelected, showCounts = true } = options;
    root.className = ('app-check-tree ' + (options.className ?? '')).trim();
    tree.setAttribute('aria-label', options.ariaLabel);
    tree.setAttribute('aria-disabled', String(!!options.disabled));
    if (showCounts) {
      summary.textContent = selectedLeafIds.size + '/' + index.leaves.length;
      if (!summary.parentNode) root.prepend(summary);
    } else summary.remove();
    const seen = new Set<string>();
    const hadFocus = tree.contains(doc.activeElement);
    let previous = activeId === undefined ? undefined : focusById.get(activeId);
    focusRows = [];
    focusById.clear();
    function render(nodes: readonly TreeNode[], parent: HTMLElement, level: number, visible = true, parentRow?: FocusRow) {
      nodes.forEach((node, i) => {
        seen.add(node.id);
        let entry = entries.get(node.id);
        if (!entry) {
          entry = createEntry();
          entries.set(node.id, entry);
        }
        const { li, row, branch, label, box, toggle, count, indent } = entry;
        const children = visibility.children.get(node)!;
        const { start, end } = index.ranges.get(node)!;
        const total = counts.eligible[end] - counts.eligible[start],
          selected = counts.selected[end] - counts.selected[start];
        const checked = node.children?.length ? total > 0 && selected === total : selectedLeafIds.has(node.id);
        const open = expandedIds.value.has(node.id) || !!visibleIds;
        const disabled = options.disabled || node.disabled || !total ||
          (!checked && maxSelected !== undefined && selectedLeafIds.size - selected + total > maxSelected);
        const rowState = { node, entry, index: focusRows.length, parent: parentRow, branch: !!children.length, open };
        if (visible) {
          focusRows.push(rowState);
          focusById.set(node.id, rowState);
        }
        li.dataset.id = node.id;
        li.tabIndex = -1;
        entry.input.tabIndex = -1;
        toggle.tabIndex = -1;
        li.setAttribute('aria-checked', selected > 0 && !checked ? 'mixed' : String(checked));
        li.setAttribute('aria-disabled', String(!!options.disabled || !!node.disabled));
        li.setAttribute('aria-level', String(level));
        if (parent.children[i] !== li) parent.insertBefore(li, parent.children[i] ?? null);
        if (children.length) {
          indent.remove();
          li.setAttribute('aria-expanded', String(open));
          const settings = {
            active: open,
            label: typeof node.label === 'string' ? node.label : node.id,
            className: 'app-check-tree__expand',
            disabled: options.disabled || node.disabled || !!visibleIds,
            onClick: () => expand(node, !open),
          };
          if (entry.disclosure) entry.disclosure.update(settings);
          else entry.disclosure = attachActionButton(toggle, 'accordion', settings);
          if (!toggle.parentNode) row.insertBefore(toggle, label);
        } else {
          li.removeAttribute('aria-expanded');
          toggle.remove();
          if (!indent.parentNode) row.insertBefore(indent, label);
        }
        box.update({
          label: node.label,
          checked,
          indeterminate: selected > 0 && !checked,
          disabled,
          onChange: (value) => select(node, value),
        });
        if (children.length && showCounts) {
          count.textContent = selected + '/' + total;
          if (!count.parentNode) row.append(count);
        } else count.remove();
        if (children.length && entry.showBranch(open)) {
          render(children, branch, level + 1, visible && open, rowState);
        }
      });
    }
    render(visibility.roots, tree, 1);
    for (const [id, item] of entries) {
      if (seen.has(id)) continue;
      entries.delete(id);
      item.dispose();
    }
    while (previous && !focusById.has(previous.node.id)) previous = previous.parent;
    const active = (previous && focusById.get(previous.node.id)) ?? focusRows[0];
    activeId = active?.node.id;
    if (active && !options.disabled) {
      active.entry.li.tabIndex = 0;
      if (hadFocus && (!tree.contains(doc.activeElement) || (!active.open && active.entry.branch.contains(doc.activeElement)))) active.entry.li.focus({ preventScroll: true });
    }
  }
  function update(next: CheckTreeSettings) {
    const previous = options;
    const newNodes = options.nodes !== next.nodes;
    if (newNodes) index = indexTree(next.nodes);
    if (newNodes || next.visibleIds !== options.visibleIds)
      visibility = visibleTree(next.nodes, index, next.visibleIds);
    if (
      newNodes ||
      next.selectedLeafIds !== options.selectedLeafIds ||
      next.visibleIds !== options.visibleIds ||
      next.selectionScope !== options.selectionScope
    )
      counts = selectionCounts(index, next);
    expandedIds.sync(next.expandedIds);
    options = { ...next };
    if (newNodes || next.selectedLeafIds !== previous.selectedLeafIds || next.visibleIds !== previous.visibleIds ||
      next.selectionScope !== previous.selectionScope || next.expandedIds !== previous.expandedIds ||
      next.disabled !== previous.disabled || next.maxSelected !== previous.maxSelected ||
      next.showCounts !== previous.showCounts || next.className !== previous.className || next.ariaLabel !== previous.ariaLabel) paint();
  }
  paint();
  return {
    update,
    dispose() {
      tree.removeEventListener('focusin', onFocus);
      tree.onkeydown = null;
      for (const item of entries.values()) item.dispose();
      entries.clear();
      tree.remove();
      summary.remove();
    },
  };
}
export const createCheckTree = (host: HTMLElement, settings: CheckTreeSettings) =>
  mountElement(host, 'div', attachCheckTree, settings);
