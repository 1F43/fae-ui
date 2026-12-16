/** Manages focus exit for autocomplete. */

import { ControllableValue } from '@fae-suite/core/state';
import { verticalIndex } from '@fae-suite/core/navigation';
import { applyInputAttributes, type InputAttributes } from './inputAttributes';
import { createOptionList, updateOptionStatus, type OptionResults } from './optionList';
import { createDomId } from '@fae-suite/core';
import { attachScrollArea } from './scrollArea';
import { showAnchoredPopup } from './anchoredPopup';
import { createOptionFilter, type ComboBoxOption } from './comboBoxOptions';
import { mountElement } from './control';
import { attachSearchField } from './searchInput';
import { createTranslator, type Translator } from '../localization/locale';
import { content, type SurfaceContent } from './surfaces';

export interface AutocompleteItem extends ComboBoxOption {
  disabled?: boolean;
  description?: string;
}

export interface AutocompleteSettings extends OptionResults, InputAttributes {
  label: string;
  items: readonly AutocompleteItem[];
  inputValue?: string;
  defaultInputValue?: string;
  onInputChange?(value: string): void;
  onSelect?(item: AutocompleteItem): void;
  filter?: ((item: AutocompleteItem, query: string) => boolean) | false;
  presentation?: 'popover' | 'inline';
  showOnFocus?: boolean;
  autoFocusOption?: boolean;
  selectOnBlur?: boolean;
  shouldFocusWrap?: boolean;
  closeOnSelect?: boolean;
  renderItem?(item: AutocompleteItem): SurfaceContent;
  onOpenChange?(open: boolean): void;
  onHighlightChange?(item: AutocompleteItem | undefined): void;
  placeholder?: string;
  description?: SurfaceContent;
  errorMessage?: SurfaceContent;
  invalid?: boolean;
  showSearchIcon?: boolean;
  className?: string;
  t?: Translator;
}

export function attachAutocomplete(root: HTMLDivElement, initial: AutocompleteSettings) {
  const doc = root.ownerDocument;
  const events = new doc.defaultView!.AbortController();
  const label = doc.createElement('label');
  const field = doc.createElement('div');
  const input = doc.createElement('input');
  const description = doc.createElement('div');
  const error = doc.createElement('div');
  const popup = doc.createElement('div');
  const frame = doc.createElement('div');
  const viewport = doc.createElement('div');
  const list = doc.createElement('div');
  const status = doc.createElement('div');
  const id = createDomId('ui-autocomplete');
  const english = createTranslator();
  let settings = initial;
  const filterOptions = createOptionFilter<AutocompleteItem>();
  let visible: readonly AutocompleteItem[] = [];
  const results = createOptionList(list, viewport, createRow, () => selected, syncActive);
  let enabled: number[] = [];
  let enabledOffsets: number[] = [];
  let renderedSettings: AutocompleteSettings | undefined;
  let renderedQuery: string | undefined;
  const win = doc.defaultView!;
  let selected = -1;
  const query = new ControllableValue(initial.defaultInputValue ?? '');
  let expanded = false;
  let positioned: ReturnType<typeof showAnchoredPopup> | undefined;
  let stopScroll: (() => void) | undefined;
  let composing = false;
  label.htmlFor = input.id = id;
  description.id = id + '-description';
  error.id = id + '-error';
  description.className = 'ui-field-description';
  error.className = 'ui-field-error';
  field.className = 'app-search-input-container';
  field.append(input);
  root.append(label, field, description, error);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.autocomplete = 'off';
  list.id = id + '-list';
  list.setAttribute('role', 'listbox');
  list.className = 'app-combobox-options';
  status.className = 'app-combobox-status';
  status.setAttribute('role', 'status');
  frame.className = 'ui-autocomplete-scroll';
  viewport.className = 'ui-autocomplete-viewport';
  frame.append(viewport);
  viewport.append(list);
  const more = doc.createElement('button');
  more.type = 'button';
  more.className = 'ui-standard-button app-combobox-more';
  more.onpointerdown = event => event.preventDefault();
  more.onclick = () => settings.onLoadMore?.();
  popup.append(frame, status, more);
  const search = attachSearchField(input, initial);

  function mark(row: HTMLElement | undefined, active: boolean) {
    if (!row) return;
    row.classList.toggle('is-active', active);
    row.toggleAttribute('data-active', active);
    row.setAttribute('aria-selected', String(active));
  }
  function syncActive() {
    const row = results.row(selected);
    mark(row, true);
    if (row) input.setAttribute('aria-activedescendant', row.id);
    else input.removeAttribute('aria-activedescendant');
  }
  function setActive(index: number, scroll = false) {
    const changed = index !== selected;
    mark(results.row(selected), false);
    selected = index;
    if (index >= 0 && scroll) results.reveal(index);
    syncActive();
    if (changed) settings.onHighlightChange?.(visible[index]);
  }
  function close(notify = true) {
    const wasOpen = expanded;
    const highlighted = selected !== -1;
    selected = -1;
    expanded = false;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-controls');
    input.removeAttribute('aria-activedescendant');
    positioned?.dispose();
    positioned = undefined;
    stopScroll?.();
    stopScroll = undefined;
    popup.remove();
    results.clear();
    renderedSettings = undefined;
    visible = [];
    enabled = [];
    enabledOffsets = [];
    if (highlighted && notify) settings.onHighlightChange?.(undefined);
    if (wasOpen && notify) settings.onOpenChange?.(false);
  }
  function write(value: string) {
    query.set(value);
    input.value = query.value;
    settings.onInputChange?.(value);
  }
  function choose(index: number) {
    const item = visible[index];
    if (!item || item.disabled) return;
    write(item.label);
    if (settings.closeOnSelect !== false && settings.presentation !== 'inline') close();
    else paint();
    settings.onSelect?.(item);
  }
  function createRow(item: AutocompleteItem, index: number) {
    const row = doc.createElement('div');
    row.id = list.id + '-' + index;
    row.className = 'symbol-item';
    mark(row, index === selected);
    if (item.disabled) row.setAttribute('aria-disabled', 'true');
    if (item.description) row.setAttribute('aria-description', item.description);
    content(row, settings.renderItem?.(item) ?? item.label);
    row.onpointerdown = event => event.preventDefault();
    row.onclick = () => choose(index);
    return row;
  }
  function paint() {
    if (input.disabled || input.readOnly) return close();
    const wasOpen = expanded;
    expanded = true;
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-controls', list.id);
    popup.className = 'symbol-selector-dropdown ui-autocomplete-results';
    if (settings.presentation === 'inline') {
      positioned?.dispose();
      positioned = undefined;
      popup.dataset.inline = '';
      if (popup.parentElement !== root) root.append(popup);
    } else {
      delete popup.dataset.inline;
      if (!positioned) positioned = showAnchoredPopup(field, popup, () => ({ matchWidth: true }));
    }
    const draft = input.value;
    if (renderedQuery !== draft || renderedSettings?.items !== settings.items || renderedSettings.filter !== settings.filter ||
      renderedSettings.renderItem !== settings.renderItem || renderedSettings.virtualize !== settings.virtualize ||
      renderedSettings.autoFocusOption !== settings.autoFocusOption) {
      const current = visible[selected]?.value;
      if (renderedQuery !== draft) viewport.scrollTop = 0;
      visible = filterOptions(settings.items, draft, settings.filter);
      enabled = [];
      enabledOffsets = [];
      visible.forEach((item, index) => {
        if (!item.disabled) { enabledOffsets[index] = enabled.length; enabled.push(index); }
      });
      const restored = visible.findIndex(item => item.value === current && !item.disabled);
      renderedSettings = { ...settings };
      renderedQuery = draft;
      const previous = selected;
      selected = restored !== -1 || settings.autoFocusOption === false ? restored : enabled[0] ?? -1;
      results.reset(visible, settings.virtualize);
      if (selected !== previous) settings.onHighlightChange?.(visible[selected]);
    }
    list.setAttribute('aria-label', settings.label);
    updateOptionStatus(status, more, visible.length, settings, settings.t ?? english);
    stopScroll ??= attachScrollArea(frame, viewport, { axis: 'y', observeContent: true });
    positioned?.position();
    if (!wasOpen) settings.onOpenChange?.(true);
  }
  input.onfocus = () => { if (settings.showOnFocus) paint(); };
  function onFocusOut(event: FocusEvent) {
    if (event.relatedTarget instanceof win.Node && (root.contains(event.relatedTarget) || popup.contains(event.relatedTarget))) return;
    if (settings.selectOnBlur && expanded && selected >= 0) choose(selected);
    if (settings.presentation !== 'inline') close();
  }
  root.addEventListener('focusout', onFocusOut, { signal: events.signal });
  popup.addEventListener('focusout', onFocusOut, { signal: events.signal });
  more.onkeydown = event => {
    if (event.key !== 'Escape' || settings.presentation === 'inline') return;
    event.preventDefault();
    event.stopPropagation();
    input.focus({ preventScroll: true });
    close();
  };
  function handleInput() {
    if (composing) return;
    const draft = input.value;
    query.set(draft);
    settings.onInputChange?.(draft);
    paint();
  }
  input.oninput = handleInput;
  input.addEventListener('compositionstart', () => { composing = true; }, { signal: events.signal });
  input.addEventListener('compositionend', () => { composing = false; handleInput(); }, { signal: events.signal });
  input.onkeydown = event => {
    if (event.defaultPrevented || event.isComposing || composing) return;
    if (event.key === 'Escape' && expanded && settings.presentation !== 'inline') {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === 'Enter' && expanded && selected !== -1) {
      event.preventDefault();
      choose(selected);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!expanded) { paint(); setActive(-1); }
      const at = enabledOffsets[selected] ?? -1;
      const next = verticalIndex(event.key, at, enabled.length, settings.shouldFocusWrap);
      if (next !== undefined && next !== at) setActive(enabled[next], true);
    }
  };
  doc.addEventListener('reset', event => {
    if (event.target !== input.form) return;
    queueMicrotask(() => {
      if (!event.defaultPrevented && !events.signal.aborted) {
        query.set(settings.defaultInputValue ?? '');
        update(settings);
      }
    });
  }, { signal: events.signal });

  function update(next: AutocompleteSettings) {
    const inlineChanged = settings.presentation !== next.presentation;
    settings = next;
    root.className = ['ui-autocomplete', next.className].filter(Boolean).join(' ');
    label.textContent = next.label;
    applyInputAttributes(input, next);
    input.placeholder = next.placeholder ?? '';
    const value = query.sync(next.inputValue);
    if (!composing && input.value !== value) input.value = value;
    if (next.invalid) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    content(description, next.description);
    content(error, next.errorMessage);
    description.hidden = next.description === undefined;
    error.hidden = !next.invalid || next.errorMessage === undefined;
    const ids = [!description.hidden && description.id, !error.hidden && error.id].filter(Boolean).join(' ');
    if (ids) input.setAttribute('aria-describedby', ids);
    else input.removeAttribute('aria-describedby');
    search.update({ showSearchIcon: next.showSearchIcon });
    if (next.presentation === 'inline' || (expanded && !inlineChanged)) paint();
    else close();
  }
  update(initial);
  return { update, dispose() {
    events.abort();
    close(false);
    search.dispose();
    root.replaceChildren();
  } };
}

export function createAutocomplete(host: HTMLElement, settings: AutocompleteSettings) {
  return mountElement(host, 'div', attachAutocomplete, settings);
}
