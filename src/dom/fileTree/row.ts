/** Manages visibility and value changes for file tree row. */

import { createDomId } from '@fae-suite/core';
import { attachCheckbox } from '../checkbox';
import { createDropdownChevron, setChevronOpen } from '../dropdownChevron';
import type { FileTreeRow, FileTreeSettings } from './model';
import * as icons from '../iconShapes';
import { renderIcon } from '../renderIcon';
import { content } from '../surfaces';
import { attachTooltip } from '../tooltip';

export function canSelect(row: FileTreeRow, options: FileTreeSettings) {
  return options.selectionMode !== 'none' && row.node.selectable !== false &&
    (!row.folder || options.selectFolders !== false);
}

export function createFileTreeRow(doc: Document) {
  const element = doc.createElement('div');
  element.className = 'ui-file-tree__row';
  element.id = createDomId('file-tree-row');
  element.setAttribute('role', 'treeitem');
  function part(name: string) {
    const span = element.appendChild(doc.createElement('span'));
    span.className = 'ui-file-tree__' + name;
    return span;
  }
  const guides = part('guides');
  const toggle = part('toggle');
  const icon = part('icon');
  const label = part('label');
  const meta = part('meta');
  let tooltip: string | undefined;
  const tip = attachTooltip(element, () => tooltip);
  const chevron = createDropdownChevron(doc, 'right');
  const check = doc.createElement('label');
  check.onmousedown = event => event.preventDefault();
  check.onclick = event => event.preventDefault();
  check.setAttribute('aria-hidden', 'true');
  icon.setAttribute('aria-hidden', 'true');
  let checkbox: ReturnType<typeof attachCheckbox> | undefined;
  let iconName: keyof typeof icons | undefined;
  function select(row: FileTreeRow, options: FileTreeSettings, selected: boolean, mixed = false) {
    const selectable = canSelect(row, options);
    if (selectable) element.setAttribute('aria-selected', String(selected));
    else element.removeAttribute('aria-selected');
    if (selectable && options.checkboxSelection) {
      const settings = {
        checked: selected, indeterminate: mixed, disabled: options.disabled || row.node.disabled, ariaLabel: row.node.label,
        onChange() {},
      };
      if (!checkbox) {
        toggle.after(check);
        checkbox = attachCheckbox(check, settings);
        check.querySelector('input')!.tabIndex = -1;
      } else checkbox.update(settings);
      element.setAttribute('aria-checked', mixed ? 'mixed' : String(selected));
    } else if (checkbox) {
      checkbox.dispose();
      checkbox = undefined;
      check.remove();
      element.removeAttribute('aria-checked');
    }
  }
  function update(row: FileTreeRow, options: FileTreeSettings, selected: boolean, status?: string, error = false, mixed = false) {
    const { node, folder, expanded, level } = row;
    const disabled = !!(options.disabled || node.disabled);
    element.dataset.id = node.id;
    element.setAttribute('aria-label', node.label);
    element.setAttribute('aria-level', String(level));
    element.setAttribute('aria-posinset', String(row.position));
    element.setAttribute('aria-setsize', String(row.size));
    element.setAttribute('aria-disabled', String(disabled));
    element.setAttribute('aria-busy', String(!!status && !error));
    element.draggable = !!options.onMove && !disabled && node.draggable !== false;
    if (folder) {
      element.setAttribute('aria-expanded', String(expanded));
      if (!chevron.parentNode) toggle.append(chevron);
      setChevronOpen(chevron, expanded);
    } else {
      element.removeAttribute('aria-expanded');
      chevron.remove();
    }
    tooltip = options.showTooltips === false || disabled ? undefined : node.description ?? node.label;
    tip.update();
    guides.style.setProperty('--_depth', String(level - 1));
    select(row, options, selected, mixed);
    icon.hidden = options.showIcons === false;
    if (!icon.hidden) {
      const custom = options.renderIcon?.(node, expanded);
      if (custom !== undefined) {
        iconName = undefined;
        content(icon, custom);
      } else {
        const name = (expanded && node.expandedIcon) || node.icon || (folder
          ? expanded ? options.expandedFolderIcon ?? 'FolderOpenIcon' : options.folderIcon ?? 'FolderIcon'
          : options.fileIcon ?? 'DocumentIcon');
        if (name !== iconName) {
          iconName = name;
          icon.replaceChildren(renderIcon(doc, icons[name]({ direction: 'right' })));
        }
      }
    }
    content(label, node.label);
    const detail = status ?? [options.showBadges !== false && node.badge, options.showCounts && folder && row.count]
      .filter(value => value !== false && value != null).join(' · ');
    content(meta, detail);
    meta.toggleAttribute('data-error', error);
    const description = [node.description, detail].filter(Boolean).join(' · ');
    if (description) element.setAttribute('aria-description', description);
    else element.removeAttribute('aria-description');
  }
  return {
    element, label, update, select,
    dispose() { tip.dispose(); checkbox?.dispose(); element.remove(); },
  };
}
