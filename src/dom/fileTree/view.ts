/** Mounts a file tree and coordinates expansion, selection, and keyboard navigation. */

import { ControllableValue, selectKey, selectRange } from '@fae-suite/core/state';
import { createFileTreeSelection } from './selection';
import { createFileTreeLoader } from './loader';
import { attachScrollArea } from '../scrollArea';
import { createTranslator } from '../../localization/locale';
import { mountElement } from '../control';
import { openContextMenu, type ContextMenuEntry } from '../contextMenu';
import { createSearchInput } from '../searchInput';
import { canSelect, createFileTreeRow } from './row';
import { createFileTreeMotion } from './motion';
import { setSurfaceElevation } from '../surfaceElevation';
import { bindLongPress } from '../longPress';
import { fileTreeRows, isFolder, type FileTreeNode, type FileTreeRow, type FileTreeSettings,
  type FileTreeDropPosition } from './model';

export type { FileTreeNode, FileTreeRow, FileTreeSettings, FileTreeDropPosition } from './model';

const english = createTranslator();

export function attachFileTree(root: HTMLElement, initial: FileTreeSettings) {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const frame = doc.createElement('div');
  const tree = frame.appendChild(doc.createElement('div'));
  const list = tree.appendChild(doc.createElement('div'));
  const measure = frame.appendChild(doc.createElement('div'));
  const message = doc.createElement('div');
  const moveStatus = doc.createElement('div');
  moveStatus.className = 'ui-file-tree__message';
  moveStatus.setAttribute('role', 'status');
  moveStatus.hidden = true;
  frame.className = 'ui-file-tree__frame ui-scroll-edge';
  tree.className = 'ui-file-tree__viewport';
  tree.setAttribute('role', 'tree');
  list.className = 'ui-file-tree__list';
  list.setAttribute('role', 'presentation');
  measure.className = 'ui-file-tree__measure';
  message.className = 'ui-file-tree__message';
  message.setAttribute('role', 'status');
  root.append(frame, message, moveStatus);
  const views = new Map<string, ReturnType<typeof createFileTreeRow>>();
  const motion = createFileTreeMotion(tree, views);
  let options = initial;
  const expanded = new ControllableValue<ReadonlySet<string>>(initialExpansion());
  const selected = new ControllableValue<ReadonlySet<string>>(new Set(initial.defaultSelectedIds));
  let active: FileTreeRow | undefined;
  let anchor: string | undefined;
  let search: ReturnType<typeof createSearchInput> | undefined;
  let menu: ReturnType<typeof openContextMenu> | undefined;
  let query = '';
  let lastFilter = '';
  const searchExpansion = new Map<string, boolean>();
  let rows: FileTreeRow[] = [];
  let byId = new Map<string, FileTreeRow>();
  let editor: HTMLInputElement | undefined;
  let typing = '', lastTyped = 0;
  let rowHeight = 0;
  let disposed = false;
  let moving: FileTreeNode | undefined;
  let heldRow: { id: string; until: number } | undefined;
  let moveMenu = false;
  const t = (key: string) => (options.t ?? english)(key);
  const filterText = () => (options.query ?? query).trim();
  const selection = () => selected.value;
  const expansion = () => expanded.value;
  const enabled = (row: FileTreeRow) => !row.node.disabled && !options.disabled;
  const selectable = (row: FileTreeRow) => enabled(row) && canSelect(row, options);
  const multiple = () => options.selectionMode === 'multiple';
  const loader = createFileTreeLoader(win, () => options, () => {
    checkboxState.invalidate();
    rebuild(true);
  });
  const { children } = loader;
  const cascade = () => !!options.selectionPropagation && !!options.checkboxSelection && multiple();
  const eligible = (node: FileTreeNode) => !node.disabled && node.selectable !== false &&
    (!isFolder(node) || options.selectFolders !== false);
  const checkboxState = createFileTreeSelection(() => options.nodes, selection, children, cascade, eligible);
  const { countSelection, checked, mixedIds } = checkboxState;

  function initialExpansion() {
    const ids = new Set(initial.defaultExpandedIds);
    if (initial.defaultExpandAll) {
      const stack = [...initial.nodes];
      while (stack.length) {
        const node = stack.pop()!;
        if (isFolder(node)) ids.add(node.id);
        if (node.children) for (const child of node.children) stack.push(child);
      }
    }
    return ids;
  }

  let lastDraw: { start: number; end: number; active?: FileTreeRow } | undefined;
  function draw(refresh = false) {
    const virtual = options.virtualize ?? rows.length > 100;
    const buffer = Math.max(0, Math.floor(options.overscan ?? 4));
    const page = rowHeight ? Math.ceil(tree.clientHeight / rowHeight) || 12 : 12;
    const top = virtual && rowHeight ? Math.min(Math.floor(tree.scrollTop / rowHeight), Math.max(0, rows.length - page)) : 0;
    const start = Math.max(0, top - buffer);
    const end = virtual ? Math.min(rows.length, top + page + buffer + 1) : rows.length;
    if (!refresh && lastDraw?.start === start && lastDraw.end === end && lastDraw.active === active) return;
    lastDraw = { start, end, active };
    const visible = rows.slice(start, end);
    if (active && active.index < start) visible.unshift(active);
    else if (active && active.index >= start + visible.length) visible.push(active);
    const keep = new Set(visible.map(row => row.node.id));
    for (const [id, view] of views) if (!keep.has(id)) {
      view.dispose();
      views.delete(id);
    }
    visible.forEach((row, index) => {
      const { node } = row;
      let view = views.get(node.id);
      const fresh = !view;
      if (!view) {
        view = createFileTreeRow(doc);
        views.set(node.id, view);
      }
      const { element } = view;
      if (fresh || refresh) {
        const error = row.expanded && loader.failed(node);
        const status = error ? t('Could not load folder.') : loader.loading(node) ? t('Loading') : undefined;
        view.update(row, options, checked(node.id), status, error, mixedIds.has(node.id));
        element.style.setProperty('--_index', String(row.index));
      }
      element.toggleAttribute('data-focused', row === active);
      if (list.children[index] !== element) list.insertBefore(element, list.children[index] ?? null);
    });
    if (active) tree.setAttribute('aria-activedescendant', views.get(active.node.id)!.element.id);
    else tree.removeAttribute('aria-activedescendant');
  }

  function rebuild(animate = false, reuseRows = false) {
    const previous = byId;
    const filter = filterText();
    if (filter !== lastFilter) {
      lastFilter = filter;
      searchExpansion.clear();
      tree.scrollTop = 0;
      reuseRows = false;
    }
    if (!reuseRows) ({ rows, byId } = fileTreeRows(options, expansion(), filter, children, searchExpansion));
    loader.sync(byId, !reuseRows);
    if (moving && !validSource(moving)) finishMove(true);
    if (dragging && !validSource(dragging)) {
      dragging = undefined;
      clearMarker();
    }
    let cursor = active;
    while (cursor && !byId.has(cursor.node.id)) cursor = cursor.parent;
    active = cursor && byId.get(cursor.node.id);
    if (!active || !enabled(active)) {
      active = rows.find(row => enabled(row) && selection().has(row.node.id)) ?? rows.find(enabled);
    }
    if (editor && (!active || !views.get(active.node.id)?.element.contains(editor) || !options.onRename ||
      active.node.editable === false)) endEdit(false);
    if (menu && (!active || (!options.contextMenuItems && !moveMenu) || !reuseRows)) {
      menu.dispose();
      menu = undefined;
    }
    if (options.animate === false || (!animate && !reuseRows)) motion.cancel();
    const play = animate && options.animate !== false ? motion.begin(previous, byId, rowHeight) : undefined;
    list.style.setProperty('--_rows', String(rows.length));
    message.hidden = !!rows.length;
    message.toggleAttribute('data-error', !!options.errorMessage);
    message.textContent = rows.length ? '' : options.loading ? t('Loading') : options.errorMessage ??
      (filter ? options.noResultsMessage ?? t('No matching files.') : options.emptyMessage ?? t('No files.'));
    tree.tabIndex = active ? 0 : -1;
    countSelection();
    draw(true);
    play?.();
  }

  function focus(row: FileTreeRow) {
    if (!enabled(row)) return;
    const changed = active !== row;
    active = row;
    if (rowHeight && tree.clientHeight) {
      const top = row.index * rowHeight;
      if (top < tree.scrollTop) tree.scrollTop = top;
      else if (top + rowHeight > tree.scrollTop + tree.clientHeight) tree.scrollTop = top + rowHeight - tree.clientHeight;
    }
    draw();
    tree.focus({ preventScroll: true });
    if (changed) options.onFocusChange?.(row.node);
  }

  function toggle(row: FileTreeRow, siblings = false) {
    if ((!row.folder && !siblings) || !enabled(row)) return;
    const next = new Set(expansion());
    const searching = !!filterText();
    function change(item: FileTreeRow, open: boolean) {
      if (searching) searchExpansion.set(item.node.id, open);
      else if (open) next.add(item.node.id);
      else next.delete(item.node.id);
    }
    if (siblings) {
      for (const item of rows) if (item.parent === row.parent && item.folder && enabled(item)) change(item, true);
    } else change(row, !row.expanded);
    if (searching) return rebuild(true);
    if (expanded.set(next)) rebuild(true);
    options.onExpandedChange?.(next, row.node);
  }

  function commit(next: Set<string>) {
    if (!next.size && options.disallowEmptySelection) return;
    if (selected.set(next)) {
      countSelection();
      for (const [id, view] of views) view.select(byId.get(id)!, options, checked(id), mixedIds.has(id));
    }
    options.onSelectionChange?.(next);
  }

  function select(row: FileTreeRow, event: MouseEvent | KeyboardEvent, check = false) {
    if (!selectable(row)) return;
    if (cascade() && check) {
      const next = new Set(selection());
      const add = !checked(row.node.id);
      const stack = [row.node];
      while (stack.length) {
        const node = stack.pop()!;
        if (node.disabled) continue;
        const descendants = children(node);
        if (descendants?.length) {
          next.delete(node.id);
          for (const child of descendants) stack.push(child);
        } else if (eligible(node)) {
          if (add) next.add(node.id);
          else next.delete(node.id);
        }
      }
      anchor = row.node.id;
      commit(next);
      return;
    }
    const additive = event.ctrlKey || event.metaKey;
    const toggle = check || additive || options.selectionBehavior === 'toggle';
    const from = anchor === undefined ? undefined : byId.get(anchor);
    if (multiple() && event.shiftKey && from && selectable(from)) {
      commit(selectRange(from.index, row.index, i => selectable(rows[i]) ? rows[i].node.id : undefined,
        additive ? selection() : undefined));
    } else {
      anchor = row.node.id;
      commit(selectKey(selection(), anchor, { multiple: multiple(), toggle }));
    }
  }

  function endEdit(save: boolean) {
    if (!editor) return;
    const field = editor;
    editor = undefined;
    const name = field.value.trim();
    field.onblur = field.onkeydown = null;
    const label = field.previousElementSibling as HTMLElement;
    label.hidden = false;
    field.remove();
    if (save && active && name && name !== active.node.label) options.onRename?.(active.node, name);
  }
  function edit(row: FileTreeRow) {
    if (!options.onRename || row.node.editable === false || editor) return;
    const label = views.get(row.node.id)!.label;
    const input = doc.createElement('input');
    editor = input;
    input.className = 'ui-field-input';
    input.setAttribute('aria-label', t('Rename'));
    input.value = row.node.label;
    label.hidden = true;
    label.after(input);
    input.onblur = () => endEdit(true);
    input.onkeydown = event => {
      event.stopPropagation();
      if (event.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) return;
      event.preventDefault();
      endEdit(event.key === 'Enter');
      tree.focus({ preventScroll: true });
    };
    input.focus();
    const dot = row.node.label.lastIndexOf('.');
    input.setSelectionRange(0, !row.folder && dot > 0 ? dot : input.value.length);
  }

  function rowAt(event: Event) {
    const element = (event.target as Element).closest<HTMLElement>('.ui-file-tree__row');
    const row = element && byId.get(element.dataset.id!);
    return row && enabled(row) ? row : undefined;
  }
  tree.onclick = event => {
    const row = rowAt(event);
    if (!row || event.target === editor) return;
    if (heldRow?.id === row.node.id && win.performance.now() < heldRow.until && menu) {
      heldRow = undefined;
      return;
    }
    const target = event.target as Element;
    focus(row);
    if (row.folder && target.closest('.ui-file-tree__toggle')) {
      if (event.detail < 2) toggle(row);
      return;
    }
    if (moving) { showRowMenu(row); return; }
    const check = !!target.closest('.custom-checkbox-container');
    if (event.detail < 2) select(row, event, check);
    if (check || event.shiftKey || event.ctrlKey || event.metaKey) return;
    if (row.folder) {
      if ((options.expandOn ?? 'click') === 'click' && event.detail < 2) toggle(row);
    } else if (options.openOn === 'click' && event.detail < 2) options.onOpen?.(row.node);
  };
  tree.ondblclick = event => {
    const row = rowAt(event);
    if (!row || (event.target as Element).closest('input, .ui-file-tree__toggle, .custom-checkbox-container')) return;
    if (row.folder) {
      if (options.expandOn === 'doubleClick') toggle(row);
    } else if (options.openOn !== 'click') options.onOpen?.(row.node);
  };
  function validSource(source: FileTreeNode) {
    const row = byId.get(source.id);
    return !!row && row.node === source && enabled(row) && source.draggable !== false && !!options.onMove;
  }
  function canMove(source: FileTreeNode, target: FileTreeRow, position: FileTreeDropPosition) {
    if (!validSource(source) || !enabled(target) || (position === 'inside' && !target.folder)) return false;
    for (let parent: FileTreeRow | undefined = target; parent; parent = parent.parent)
      if (parent.node.id === source.id) return false;
    return options.canDrop?.(source, target.node, position) !== false;
  }
  const canStart = (row: FileTreeRow) => !!options.onMove && options.accessibleMove !== false &&
    enabled(row) && row.node.draggable !== false;
  function finishMove(cancel: boolean) {
    const source = moving;
    moving = undefined;
    moveStatus.hidden = true;
    moveStatus.textContent = '';
    if (cancel && source) options.onMoveCancel?.(source);
    return source;
  }
  function startMove(row: FileTreeRow) {
    if (!canStart(row)) return;
    moving = row.node;
    moveStatus.hidden = false;
    moveStatus.textContent = t('Choose a destination, then press Enter or tap the row.');
    options.onMoveStart?.(row.node);
  }
  function showRowMenu(row: FileTreeRow, event?: MouseEvent) {
    if (editor) return;
    const source = moving;
    if (!source && !canStart(row) && !options.onContextMenu && !options.contextMenuItems) return;
    event?.preventDefault();
    focus(row);
    if (event && !source) options.onContextMenu?.(row.node, event);
    const items: ContextMenuEntry[] = source ? [
      ...(['before', 'inside', 'after'] as const).map((position, index) => ({
        label: t(['Move before', 'Move inside', 'Move after'][index]),
        disabled: !canMove(source, row, position),
        action() {
          if (!canMove(source, row, position)) return;
          finishMove(false);
          options.onMove?.(source, row.node, position);
        },
      })),
      { label: t('Cancel move'), action: () => finishMove(true) },
    ] : [...(options.contextMenuItems?.(row.node, row.expanded) ?? [])];
    if (!source && canStart(row)) items.push({ label: t('Move…'), action: () => startMove(row) });
    const anchor = views.get(row.node.id)?.element;
    if (!anchor || !items.length) return;
    menu?.dispose();
    moveMenu = !!source || canStart(row);
    const position = event?.clientX || event?.clientY
      ? { x: event.clientX, y: event.clientY } : { side: 'bottom' as const };
    menu = openContextMenu(anchor, {
      ...position, items, label: row.node.label, t: options.t, onClose() { menu = undefined; moveMenu = false; },
    });
  }
  tree.oncontextmenu = event => {
    const row = event.target === tree ? active : rowAt(event);
    if (row) showRowMenu(row, event);
  };
  const touchMenu = bindLongPress(tree, () => moving || options.onMove || options.contextMenuItems ? 500 : false, event => {
    const row = rowAt(event);
    if (row) {
      heldRow = { id: row.node.id, until: win.performance.now() + 700 };
      showRowMenu(row);
    }
  });
  tree.onkeydown = event => {
    const row = active;
    if (!row || editor || event.defaultPrevented || event.isComposing || event.altKey) return;
    const key = event.key;
    const command = event.ctrlKey || event.metaKey;
    const direction = key === 'ArrowUp' || key === 'End' ? -1 : 1;
    if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
      let i = key === 'Home' ? -1 : key === 'End' ? rows.length : row.index;
      for (let n = 0; n < rows.length; n++) {
        i += direction;
        if (options.shouldFocusWrap) i = (i + rows.length) % rows.length;
        if (!rows[i]) break;
        if (enabled(rows[i])) {
          if (event.shiftKey && multiple()) {
            anchor ??= row.node.id;
            select(rows[i], event);
          }
          focus(rows[i]);
          break;
        }
      }
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const forward = (key === 'ArrowRight') !== (win.getComputedStyle(tree).direction === 'rtl');
      if (forward && row.expanded) {
        for (let i = row.index + 1; i < rows.length && rows[i].level > row.level; i++) {
          if (rows[i].parent === row && enabled(rows[i])) {
            focus(rows[i]);
            break;
          }
        }
      } else if (!forward && !row.expanded) {
        if (row.parent) focus(row.parent);
      } else toggle(row);
    } else if (key === 'ContextMenu' || (event.shiftKey && key === 'F10')) {
      showRowMenu(row, new win.MouseEvent('contextmenu', { cancelable: true }));
    }
    else if (key === 'Escape' && moving) finishMove(true);
    else if (command && event.shiftKey && key.toLowerCase() === 'm' && canStart(row)) startMove(row);
    else if (key === 'Enter') {
      if (moving) showRowMenu(row);
      else if (row.folder) toggle(row);
      else { select(row, event); options.onOpen?.(row.node); }
    } else if (key === ' ') select(row, event, true);
    else if (key === '*') toggle(row, true);
    else if (key === 'F2' && options.onRename) edit(row);
    else if (key === 'Delete' && options.onDelete) options.onDelete(row.node);
    else if (key.toLowerCase() === 'a' && command && multiple()) {
      commit(new Set(rows.filter(selectable).map(item => item.node.id)));
    } else if (key.length === 1 && !command && options.typeAhead !== false) {
      const now = win.performance.now();
      typing = (now - lastTyped < 600 ? typing : '') + key.toLowerCase();
      lastTyped = now;
      const prefix = [...typing].every(letter => letter === typing[0]) ? typing[0] : typing;
      for (let n = 1; n <= rows.length; n++) {
        const candidate = rows[(row.index + n) % rows.length];
        if (enabled(candidate) && candidate.node.label.toLowerCase().startsWith(prefix)) {
          focus(candidate);
          break;
        }
      }
    } else return;
    event.preventDefault();
  };

  let dragging: FileTreeNode | undefined;
  let marker: HTMLElement | undefined;
  function clearMarker() {
    if (marker) delete marker.dataset.drop;
    marker = undefined;
  }
  function drop(event: DragEvent) {
    const target = rowAt(event);
    if (!target || !dragging || !options.onMove) return;
    const element = views.get(target.node.id)!.element;
    const rect = element.getBoundingClientRect();
    const offset = (event.clientY - rect.top) / rect.height;
    const position: FileTreeDropPosition = target.folder && offset >= .25 && offset <= .75
      ? 'inside' : offset < .5 ? 'before' : 'after';
    if (!canMove(dragging, target, position)) return clearMarker();
    event.preventDefault();
    if (event.type === 'drop') {
      clearMarker();
      const source = dragging;
      dragging = undefined;
      options.onMove(source, target.node, position);
    } else {
      if (marker !== element) clearMarker();
      marker = element;
      element.dataset.drop = position;
    }
  }
  tree.ondragstart = event => {
    const row = rowAt(event);
    if (!row || !options.onMove || row.node.draggable === false || editor) { event.preventDefault(); return; }
    dragging = row.node;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', row.node.label);
    }
  };
  tree.ondragover = tree.ondrop = drop;
  tree.ondragleave = event => { if (!marker?.contains(event.relatedTarget as Node | null)) clearMarker(); };
  tree.ondragend = () => { dragging = undefined; clearMarker(); };

  function update(next: FileTreeSettings) {
    const resetLoader = options.loadKey !== next.loadKey || !!options.loadChildren !== !!next.loadChildren;
    if (resetLoader) {
      loader.reset();
      checkboxState.invalidate();
    }
    const previousExpansion = expansion();
    const animate = previousExpansion !== expanded.sync(next.expandedIds);
    selected.sync(next.selectedIds);
    const reuseRows = rows.length > 0 && !resetLoader && !animate && options.nodes === next.nodes &&
      options.disabled === next.disabled &&
      options.foldersFirst === next.foldersFirst && options.sort === next.sort && options.filter === next.filter &&
      options.loading === next.loading && options.errorMessage === next.errorMessage;
    if (options.nodes !== next.nodes || options.selectFolders !== next.selectFolders ||
      options.selectionPropagation !== next.selectionPropagation || options.checkboxSelection !== next.checkboxSelection)
      checkboxState.invalidate();
    if (!next.onMove || next.accessibleMove === false || next.disabled) finishMove(false);
    options = { ...next };
    root.className = ['ui-file-tree', options.className].filter(Boolean).join(' ');
    setSurfaceElevation(root, options.elevation);
    root.toggleAttribute('data-compact', !!options.compact);
    root.toggleAttribute('data-bordered', options.bordered !== false);
    root.toggleAttribute('data-guides', options.showGuides !== false);
    root.toggleAttribute('data-mono', options.monospace !== false);
    root.toggleAttribute('data-motion-disabled', options.animate === false);
    function length(name: string, value?: number) {
      root.style.setProperty(name, value !== undefined && value > 0 ? value + 'px' : '');
    }
    length('--_indent', options.indent);
    length('--_height', options.rowHeight);
    length('--_max-height', options.maxHeight);
    tree.setAttribute('aria-label', options.ariaLabel);
    tree.setAttribute('aria-multiselectable', String(multiple()));
    tree.setAttribute('aria-disabled', String(!!options.disabled));
    tree.setAttribute('aria-busy', String(!!options.loading));
    if (options.search) {
      const settings = {
        type: 'search', value: options.query ?? query, disabled: options.disabled,
        ariaLabel: t('Search files'), placeholder: options.searchPlaceholder ?? t('Search…'),
        onChange(value: string) {
          if (options.query === undefined) {
            query = value;
            rebuild();
          } else search?.update(settings);
          options.onQueryChange?.(value);
        },
      };
      if (search) search.update(settings);
      else { search = createSearchInput(root, settings); root.prepend(root.lastElementChild!); }
    } else {
      search?.dispose();
      search = undefined;
      query = '';
    }
    if (!rowHeight || !observerReady || options.rowHeight !== measuredOption || options.compact !== measuredCompact) {
      rowHeight = measure.getBoundingClientRect().height || options.rowHeight || 0;
      measuredOption = options.rowHeight;
      measuredCompact = options.compact;
    }
    rebuild(animate, reuseRows);
  }
  let observerReady = false;
  let measuredOption: number | undefined;
  let measuredCompact: boolean | undefined;
  update(initial);
  const stopScroll = attachScrollArea(frame, tree, { axis: 'y', observeContent: true });
  const observer = win.ResizeObserver && new win.ResizeObserver(() => {
    if (disposed) return;
    rowHeight = measure.getBoundingClientRect().height || options.rowHeight || 0;
    draw();
  });
  observer?.observe(measure);
  observer?.observe(tree);
  observerReady = !!observer;
  let scrollFrame: number | undefined;
  tree.onscroll = () => {
    if (scrollFrame !== undefined || !(options.virtualize ?? rows.length > 100)) return;
    scrollFrame = win.requestAnimationFrame(() => { scrollFrame = undefined; draw(); });
  };
  return {
    update,
    dispose() {
      disposed = true;
      if (scrollFrame !== undefined) win.cancelAnimationFrame(scrollFrame);
      observer?.disconnect();
      touchMenu.dispose();
      motion.cancel();
      stopScroll();
      menu?.dispose();
      endEdit(false);
      loader.reset();
      for (const view of views.values()) view.dispose();
      views.clear();
      search?.dispose();
      frame.remove();
      message.remove();
      moveStatus.remove();
    },
  };
}

export const createFileTree = (host: HTMLElement, settings: FileTreeSettings) =>
  mountElement(host, 'div', attachFileTree, settings);
