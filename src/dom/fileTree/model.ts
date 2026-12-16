/** Defines tree nodes and visible rows and supplies the model operations used by tree controls. */

import type { Translator } from '../../localization/locale';
import type { IconName } from '../icon';
import type { ContextMenuEntry } from '../contextMenu';
import type { SurfaceElevation } from '../surfaceElevation';

export interface FileTreeNode {
  id: string;
  label: string;
  children?: readonly FileTreeNode[];
  folder?: boolean;
  icon?: IconName;
  expandedIcon?: IconName;
  badge?: string;
  description?: string;
  disabled?: boolean;
  selectable?: boolean;
  editable?: boolean;
  draggable?: boolean;
}

export type FileTreeDropPosition = 'before' | 'inside' | 'after';

export interface FileTreeSettings {
  nodes: readonly FileTreeNode[];
  ariaLabel: string;
  expandedIds?: ReadonlySet<string>;
  defaultExpandedIds?: readonly string[];
  defaultExpandAll?: boolean;
  onExpandedChange?(ids: ReadonlySet<string>, node: FileTreeNode): void;
  selectedIds?: ReadonlySet<string>;
  defaultSelectedIds?: readonly string[];
  onSelectionChange?(ids: ReadonlySet<string>): void;
  selectionMode?: 'none' | 'single' | 'multiple';
  selectionBehavior?: 'replace' | 'toggle';
  selectFolders?: boolean;
  checkboxSelection?: boolean;
  selectionPropagation?: boolean;
  disallowEmptySelection?: boolean;
  expandOn?: 'click' | 'doubleClick' | 'chevron';
  openOn?: 'click' | 'doubleClick';
  onOpen?(node: FileTreeNode): void;
  onFocusChange?(node: FileTreeNode): void;
  onContextMenu?(node: FileTreeNode, event: MouseEvent): void;
  contextMenuItems?(node: FileTreeNode, expanded: boolean): readonly ContextMenuEntry[];
  onRename?(node: FileTreeNode, label: string): void;
  onDelete?(node: FileTreeNode): void;
  onMove?(node: FileTreeNode, target: FileTreeNode, position: FileTreeDropPosition): void;
  accessibleMove?: boolean;
  onMoveStart?(node: FileTreeNode): void;
  onMoveCancel?(node: FileTreeNode): void;
  canDrop?(node: FileTreeNode, target: FileTreeNode, position: FileTreeDropPosition): boolean;
  loadChildren?(node: FileTreeNode, signal: AbortSignal): Promise<readonly FileTreeNode[]>;
  /** Change this key to cancel pending loads and refresh expanded folders. */
  loadKey?: string | number;
  onLoadError?(node: FileTreeNode, error: unknown): void;
  search?: boolean;
  searchPlaceholder?: string;
  query?: string;
  onQueryChange?(value: string): void;
  filter?(node: FileTreeNode, query: string): boolean;
  sort?: 'none' | 'ascending' | 'descending';
  foldersFirst?: boolean;
  showIcons?: boolean;
  showGuides?: boolean;
  showCounts?: boolean;
  showBadges?: boolean;
  showTooltips?: boolean;
  fileIcon?: IconName;
  folderIcon?: IconName;
  expandedFolderIcon?: IconName;
  renderIcon?(node: FileTreeNode, expanded: boolean): Node | string | undefined;
  indent?: number;
  rowHeight?: number;
  maxHeight?: number;
  compact?: boolean;
  monospace?: boolean;
  bordered?: boolean;
  elevation?: SurfaceElevation;
  animate?: boolean;
  virtualize?: boolean;
  overscan?: number;
  shouldFocusWrap?: boolean;
  typeAhead?: boolean;
  disabled?: boolean;
  loading?: boolean;
  emptyMessage?: string;
  noResultsMessage?: string;
  errorMessage?: string;
  className?: string;
  t?: Translator;
}

export interface FileTreeRow {
  node: FileTreeNode;
  parent?: FileTreeRow;
  level: number;
  position: number;
  size: number;
  index: number;
  folder: boolean;
  expanded: boolean;
  count?: number;
}

export const isFolder = (node: FileTreeNode) => node.children !== undefined || !!node.folder;

export function fileTreeRows(
  options: FileTreeSettings, expanded: ReadonlySet<string>, query: string,
  children: (node: FileTreeNode) => readonly FileTreeNode[] | undefined,
  searchExpansion: ReadonlyMap<string, boolean>,
) {
  const rows: FileTreeRow[] = [];
  const byId = new Map<string, FileTreeRow>();
  const matches = new Set<string>();
  const needle = query.toLowerCase();
  function match(node: FileTreeNode) {
    const nested = children(node);
    nested?.forEach(match);
    if ((options.filter?.(node, query) ?? node.label.toLowerCase().includes(needle)) ||
      nested?.some(child => matches.has(child.id))) matches.add(node.id);
  }
  if (query) options.nodes.forEach(match);

  const direction = options.sort === 'descending' ? -1 : options.sort === 'ascending' ? 1 : 0;
  function visit(nodes: readonly FileTreeNode[], parent?: FileTreeRow, filtered = !!query) {
    let siblings = filtered ? nodes.filter(node => matches.has(node.id)) : nodes;
    if (options.foldersFirst || direction) {
      siblings = [...siblings].sort((a, b) =>
        (options.foldersFirst && Number(isFolder(b)) - Number(isFolder(a))) ||
        (direction && direction * a.label.localeCompare(b.label)));
    }
    siblings.forEach((node, i) => {
      if (byId.has(node.id)) throw new Error('FileTree node IDs must be unique');
      const nested = children(node);
      const folder = isFolder(node);
      const hasMatches = filtered && !!nested?.some(child => matches.has(child.id));
      const row: FileTreeRow = {
        node, parent, folder, level: (parent?.level ?? 0) + 1, position: i + 1,
        size: siblings.length, index: rows.length, count: nested?.length,
        expanded: folder && (query ? searchExpansion.get(node.id) ?? hasMatches : expanded.has(node.id)),
      };
      byId.set(node.id, row);
      rows.push(row);
      if (row.expanded && nested) visit(nested, row, hasMatches);
    });
  }
  if (!options.loading && !options.errorMessage) visit(options.nodes);
  return { rows, byId };
}
