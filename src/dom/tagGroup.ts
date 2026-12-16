/** Provides description, error, and empty for tag group. */

import { ControllableValue, selectKey } from '@fae-suite/core/state';
import { navigationIndex, navigationKey } from '@fae-suite/core/navigation';
import { createDomId } from '@fae-suite/core';
import { mountElement } from './control';
import { content, type SurfaceContent } from './surfaces';
import { attachLink, type LinkSettings } from './link';
import { createTagRemoveButton } from './tagChip';
import { createTranslator, type Translator } from '../localization/locale';

export interface TagGroupItem {
  id: string;
  label: SurfaceContent;
  textValue?: string;
  href?: string;
  target?: string;
  disabled?: boolean;
  removable?: boolean;
}

export interface TagGroupSettings {
  label: SurfaceContent;
  items: readonly TagGroupItem[];
  description?: SurfaceContent;
  errorMessage?: SurfaceContent;
  emptyMessage?: SurfaceContent;
  selectionMode?: 'none' | 'single' | 'multiple';
  selectionBehavior?: 'toggle' | 'replace';
  selectedKeys?: readonly string[];
  defaultSelectedKeys?: readonly string[];
  onSelectionChange?(keys: string[]): void;
  onAction?(id: string): void;
  onRemove?(keys: string[]): void;
  disallowEmptySelection?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  t?: Translator;
}

export function attachTagGroup(root: HTMLDivElement, initial: TagGroupSettings) {
  const doc = root.ownerDocument;
  const id = createDomId('ui-tag-group');
  const label = doc.createElement('div');
  const description = doc.createElement('div');
  const error = doc.createElement('div');
  const empty = doc.createElement('div');
  const list = doc.createElement('ul');
  const english = createTranslator();
  label.id = id + '-label';
  description.id = id + '-description';
  error.id = id + '-error';
  error.className = 'ui-field-error';
  description.className = empty.className = 'ui-field-description';
  list.className = 'ui-tag-group__items';
  list.setAttribute('aria-labelledby', label.id);
  root.append(label, list, description, error, empty);
  let settings = initial;
  const selection = new ControllableValue<readonly string[]>(initial.defaultSelectedKeys ?? []);
  let selected: ReadonlySet<string>;
  let focusedKey: string | undefined;
  const entries = new Map<string, {
    row: HTMLLIElement; cell: HTMLDivElement; text: HTMLSpanElement; action: HTMLAnchorElement;
    link: ReturnType<typeof attachLink>; remove: HTMLButtonElement;
  }>();

  function choose(key: string, event: MouseEvent | KeyboardEvent) {
    if (!settings.selectionMode || settings.selectionMode === 'none') return;
    const keys = selectKey(selected, key, {
      multiple: settings.selectionMode === 'multiple',
      toggle: settings.selectionBehavior !== 'replace' || event.ctrlKey || event.metaKey,
    });
    if (!keys.size && settings.disallowEmptySelection) return;
    const next = [...keys];
    if (selection.set(next)) update(settings);
    settings.onSelectionChange?.(next);
  }
  function remove(key: string) {
    const item = settings.items.find(item => item.id === key);
    if (!item || item.disabled || item.removable === false || settings.disabled) return;
    settings.onRemove?.([key]);
  }
  function focusRow(key: string) {
    const entry = entries.get(key);
    if (!entry) return;
    const old = focusedKey && entries.get(focusedKey);
    if (old) old.row.tabIndex = -1;
    focusedKey = key;
    entry.row.tabIndex = 0;
    entry.row.focus();
  }
  function update(next: TagGroupSettings) {
    settings = next;
    root.className = ['ui-tag-group', next.className].filter(Boolean).join(' ');
    content(label, next.label);
    content(description, next.description);
    content(error, next.errorMessage);
    content(empty, next.emptyMessage ?? (next.t ?? english)('No options found'));
    description.hidden = next.description === undefined;
    error.hidden = !next.invalid || next.errorMessage === undefined;
    empty.hidden = !!next.items.length;
    const ids = [!description.hidden && description.id, !error.hidden && error.id].filter(Boolean).join(' ');
    if (ids) list.setAttribute('aria-describedby', ids);
    else list.removeAttribute('aria-describedby');
    if (next.invalid) list.setAttribute('aria-invalid', 'true');
    else list.removeAttribute('aria-invalid');
    selected = new Set(selection.sync(next.selectedKeys));
    const keys = new Set(next.items.map(item => item.id));
    if (keys.size !== next.items.length) throw new Error('Tag group IDs must be unique');
    const navigable = next.items.filter(item => !next.disabled && !item.disabled).map(item => item.id);
    const interactive = Boolean(next.onAction || next.onRemove || next.items.some(item => item.href) ||
      (next.selectionMode && next.selectionMode !== 'none'));
    if (interactive) list.setAttribute('role', 'grid');
    else list.removeAttribute('role');
    if (next.selectionMode === 'multiple') list.setAttribute('aria-multiselectable', 'true');
    else list.removeAttribute('aria-multiselectable');
    const oldFocus = focusedKey ? entries.get(focusedKey) : undefined;
    const focusLost = oldFocus && !navigable.includes(focusedKey!) && oldFocus.row.contains(doc.activeElement);
    if (!focusedKey || !navigable.includes(focusedKey)) focusedKey = navigable[0];
    for (const [key, entry] of entries) {
      if (keys.has(key)) continue;
      entry.link.dispose();
      entry.row.remove();
      entries.delete(key);
    }
    next.items.forEach((item, i) => {
      let entry = entries.get(item.id);
      if (!entry) {
        const row = doc.createElement('li');
        const cell = doc.createElement('div');
        const text = doc.createElement('span');
        const action = doc.createElement('a');
        const removeButton = createTagRemoveButton(doc);
        const link = attachLink(action, { label: '' });
        row.className = 'ui-tag-chip';
        cell.className = 'ui-tag-group__cell';
        text.className = 'ui-tag-label';
        row.append(cell);
        cell.append(text, removeButton);
        entry = { row, cell, action, text, link, remove: removeButton };
        entries.set(item.id, entry);
      }
      const { row, cell, text, action, link, remove: removeButton } = entry;
      const disabled = next.disabled || item.disabled;
      const selectable = next.selectionMode === 'single' || next.selectionMode === 'multiple';
      row.tabIndex = interactive && !disabled && focusedKey === item.id ? 0 : -1;
      row.toggleAttribute('data-selected', selectable && selected.has(item.id));
      row.toggleAttribute('data-interactive', interactive && !disabled);
      row.toggleAttribute('data-disabled', !!disabled);
      if (interactive) {
        row.setAttribute('role', 'row');
        cell.setAttribute('role', 'gridcell');
      } else {
        row.removeAttribute('role');
        cell.removeAttribute('role');
      }
      if (selectable) row.setAttribute('aria-selected', String(selected.has(item.id)));
      else row.removeAttribute('aria-selected');
      if (disabled) row.setAttribute('aria-disabled', 'true');
      else row.removeAttribute('aria-disabled');
      const linkSettings: LinkSettings = {
        href: item.href, target: item.target, disabled, label: item.label,
        variant: 'quiet', underline: 'hover', className: 'ui-tag-label', onPress: () => next.onAction?.(item.id),
      };
      if (item.href) {
        link.update(linkSettings);
        action.tabIndex = -1;
        if (text.parentNode === cell) text.replaceWith(action);
      } else {
        content(text, item.label);
        if (action.parentNode === cell) action.replaceWith(text);
      }
      const name = item.textValue ?? (typeof item.label === 'string' ? item.label : item.label.textContent ?? item.id);
      removeButton.setAttribute('aria-label', (next.t ?? english)('Remove {value}', { value: name }));
      removeButton.hidden = !next.onRemove || item.removable === false;
      removeButton.disabled = !!disabled;
      removeButton.tabIndex = -1;
      removeButton.onclick = () => remove(item.id);
      row.onclick = event => {
        if (disabled || !interactive || removeButton.contains(event.target as Node) || action.contains(event.target as Node)) return;
        focusRow(item.id);
        if (selectable) choose(item.id, event);
        else next.onAction?.(item.id);
      };
      row.onkeydown = event => {
        if (!interactive || event.target !== row || disabled || event.defaultPrevented || event.isComposing) return;
        const key = event.key;
        const rtl = doc.defaultView!.getComputedStyle(row).direction === 'rtl';
        const vertical = key === 'ArrowUp' || key === 'ArrowDown';
        const index = navigationIndex(navigationKey(key, vertical, rtl), navigable.indexOf(item.id), navigable.length);
        if (index !== undefined) {
          event.preventDefault();
          focusRow(navigable[index]);
        } else if (key === 'Backspace' || key === 'Delete') {
          if (removeButton.hidden) return;
          event.preventDefault();
          remove(item.id);
        } else if (key === 'Enter' || key === ' ') {
          event.preventDefault();
          if (key === 'Enter' && item.href) action.click();
          else if (selectable) choose(item.id, event);
          else next.onAction?.(item.id);
        }
      };
      if (list.children[i] !== row) list.insertBefore(row, list.children[i] ?? null);
    });
    if (focusLost && focusedKey) focusRow(focusedKey);
  }
  update(initial);
  return { update, dispose() {
    for (const entry of entries.values()) entry.link.dispose();
    entries.clear();
    root.replaceChildren();
  } };
}

export function createTagGroup(host: HTMLElement, settings: TagGroupSettings) {
  return mountElement(host, 'div', attachTagGroup, settings);
}
