/** Manages pointer gestures for combo box. */

import { verticalIndex } from '@fae-suite/core/navigation';
import { createOptionList, updateOptionStatus, type OptionResults } from './optionList';
import { content } from './surfaces';
import { createDomId, themePixels } from '@fae-suite/core';
import { transientBackdropLayer, transientOverlayLayer } from './overlayLayers';
import { attachOverlayScope } from '@fae-suite/core/overlay';
import { attachSearchField } from './searchInput';
import { attachScrollArea } from './scrollArea';
import { createDropdownChevron, setChevronOpen } from './dropdownChevron';
import { attachTooltip } from './tooltip';
import { mountDropdown, positionDropdown } from './dropdownPosition';
import type { LocaleScope } from '@fae-suite/core/locale';
import { createTranslator, type Translator } from '../localization/locale';
import { createOptionFilter, type ComboBoxOption } from './comboBoxOptions';

export type { ComboBoxOption } from './comboBoxOptions';

export interface ComboBoxSettings extends OptionResults {
  options: readonly ComboBoxOption[];
  value: string;
  /** Used when the selected value is outside the current page of options. */
  selectedOption?: ComboBoxOption;
  onChange(value: string): void;
  ariaLabel?: string;
  placeholder?: string;
  locale?: string;
  className?: string;
  triggerWidth?: string | number;
  triggerHeight?: string | number;
  variant?: 'default' | 'inline';
  triggerPadding?: string | number;
  triggerGap?: string | number;
  triggerMinWidth?: number;
  showBackdrop?: boolean;
  overlayZIndex?: number;
  showTooltips?: boolean;
  t?: Translator;
  /** @deprecated Reserved for compatibility with existing render adapters. */
  onContentChange?(): void;
  'aria-invalid'?: string;
  'aria-description'?: string;
  'aria-describedby'?: string;
  disabled?: boolean;
  /** Auto shows search for five or more options or when onQueryChange is provided. */
  showSearch?: boolean | 'auto';
  query?: string;
  defaultQuery?: string;
  onQueryChange?(query: string): void;
  /** Set to false when the server filters results. */
  filter?: false | ((option: ComboBoxOption, query: string) => boolean);
  onOpenChange?(open: boolean): void;
  closeOnSelect?: boolean;
  minWidth?: number;
  maxWidth?: number;
  localeScope?: LocaleScope;
  renderOption?(option: ComboBoxOption, selected: boolean): Node | string;
  renderValue?(option: ComboBoxOption): Node | string;
}

export function createComboBox(host: HTMLElement, initial: ComboBoxSettings) {
  return mountComboBox(host, initial);
}

export function mountComboBox(host: HTMLElement, initial: ComboBoxSettings, publish?: () => void) {
  const doc = host.ownerDocument;
  const win = doc.defaultView!;
  const trigger = doc.createElement('button');
  const label = doc.createElement('span');
  const arrow = createDropdownChevron(doc);
  trigger.type = 'button';
  trigger.setAttribute('aria-haspopup', 'listbox');
  label.className = 'app-combobox-value';
  trigger.append(label, arrow);
  host.append(trigger);

  const popup = doc.createElement('div');
  popup.className = 'symbol-selector-dropdown';
  popup.style.cssText = 'position:fixed;max-height:var(--combobox-max-height)';
  const backdrop = doc.createElement('div');
  backdrop.className = 'symbol-selector-dropdown-backdrop';
  backdrop.style.cssText = 'position:fixed;inset:0';
  backdrop.onmousedown = () => close();
  const search = doc.createElement('input');
  search.type = 'search';
  search.className = 'app-search-input';
  const searchHeader = doc.createElement('div');
  searchHeader.className = 'ui-combobox-search';
  searchHeader.classList.add('app-search-input-container');
  searchHeader.append(search);
  const searchField = attachSearchField(search, {});
  const viewport = doc.createElement('div');
  viewport.className = 'ui-combobox-viewport';
  const list = doc.createElement('div');
  list.id = createDomId('ui-combobox-list');
  list.className = 'app-combobox-options';
  list.setAttribute('role', 'listbox');
  search.setAttribute('aria-controls', list.id);
  viewport.append(list);
  const frame = doc.createElement('div');
  frame.className = 'ui-combobox-scroll';
  frame.append(viewport);
  const status = doc.createElement('div');
  status.className = 'app-combobox-status';
  status.setAttribute('role', 'status');
  const more = doc.createElement('button');
  more.type = 'button';
  more.className = 'ui-standard-button app-combobox-more';
  more.onclick = () => options.onLoadMore?.();
  popup.append(searchHeader, frame, status, more);
  let stopScroll: (() => void) | undefined;

  let options = initial;
  let query = initial.defaultQuery ?? '';
  let selectedOptions: ComboBoxSettings['options'] | undefined;
  let selectedValue: string | undefined;
  let selectedOption: ComboBoxOption | undefined;
  let currentLocale = initial.locale ?? initial.localeScope?.locale;
  const tooltip = attachTooltip(trigger, () =>
    options.showTooltips && !options.disabled && !open ? options.ariaLabel : undefined,
  );
  let visible: readonly ComboBoxOption[] = [];
  const filterOptions = createOptionFilter<ComboBoxOption>();
  const indexes = new Map<string, number>();
  let active = -1;
  const results = createOptionList(list, viewport, createRow, () => active, () => {
    focusActive();
    notifyContent();
  });
  let focusPending = false;
  let open: ReturnType<typeof mountDropdown> | undefined;
  let scope: LocaleScope | undefined;
  let unsubscribe: (() => void) | undefined;
  let refreshVersion = 0;

  function notifyContent() {
    publish?.();
    options.onContentChange?.();
  }

  let translate = createTranslator(initial.locale ?? initial.localeScope?.locale);
  function t(key: string) {
    return (options.t ?? translate)(key);
  }
  function selectValue(value: string) {
    if (options.closeOnSelect !== false) {
      close(true);
      options.onChange(value);
      return;
    }
    options.onChange(value);
    if (open && !searchHeader.hidden) {
      search.focus({ preventScroll: true });
      if (search.value) {
        changeQuery('');
      }
    }
  }
  const length = (value: string | number) => (typeof value === 'number' ? value + 'px' : value);
  let detachBackdrop: (() => void) | undefined;
  function syncBackdrop() {
    const layer = options.overlayZIndex;
    popup.style.zIndex = layer === undefined ? transientOverlayLayer : String(layer);
    backdrop.style.zIndex = layer === undefined ? transientBackdropLayer : String(layer - 1);
    if (options.showBackdrop && open && popup.parentNode) {
      if (!backdrop.isConnected) {
        popup.before(backdrop);
        detachBackdrop = attachOverlayScope(trigger, backdrop);
      }
    } else {
      detachBackdrop?.();
      detachBackdrop = undefined;
      backdrop.remove();
    }
  }
  function drawTrigger() {
    if (selectedOptions !== options.options || selectedValue !== options.value) {
      selectedOptions = options.options;
      selectedValue = options.value;
      selectedOption = options.options.find((option) => option.value === options.value);
    }
    const selected = selectedOption ?? (options.selectedOption?.value === options.value ? options.selectedOption : undefined);
    content(label, selected
      ? (options.renderValue?.(selected) ?? selected.label)
      : (options.placeholder ?? t('Select...')));
    trigger.className =
      'app-combobox-trigger app-surface-button ' +
      (selected ? 'has-value' : 'is-placeholder') +
      (open ? ' is-open' : '');
    if (options.variant === 'inline') trigger.classList.add('app-combobox-trigger--inline');
    if (options.className) trigger.className += ' ' + options.className;
    trigger.style.width = length(options.triggerWidth ?? '100%');
    trigger.style.height = length(options.triggerHeight ?? 'var(--ui-control-height)');
    trigger.style.flex = options.triggerWidth === undefined ? '' : '0 0 ' + length(options.triggerWidth);
    trigger.style.minWidth = options.triggerMinWidth === undefined ? '' : options.triggerMinWidth + 'px';
    trigger.style.padding = length(options.triggerPadding ?? (options.variant === 'inline' ? 0 : 'var(--card-gap) var(--space-5)'));
    trigger.style.paddingBlock = '0';
    trigger.style.gap = length(options.triggerGap ?? 'var(--space-4)');
    tooltip.update();
    for (const attr of ['aria-invalid', 'aria-description', 'aria-describedby'] as const) {
      if (options[attr] == null) trigger.removeAttribute(attr);
      else trigger.setAttribute(attr, options[attr]!);
    }
    trigger.setAttribute('aria-expanded', String(!!open));
    if (open) trigger.setAttribute('aria-controls', list.id);
    else trigger.removeAttribute('aria-controls');
    trigger.disabled = !!options.disabled;
    if (options.ariaLabel) trigger.setAttribute('aria-label', options.ariaLabel);
    else trigger.removeAttribute('aria-label');
    setChevronOpen(arrow, !!open);
  }
  function renderSelection(row: HTMLElement, option: ComboBoxOption) {
    const selected = option.value === options.value;
    row.classList.toggle('selected', selected);
    row.setAttribute('aria-selected', String(selected));
    content(row, options.renderOption?.(option, selected) ?? option.label);
  }

  function updateSelection(value: string) {
    const index = indexes.get(value);
    if (index === undefined) return;
    const row = results.row(index);
    if (row) renderSelection(row, visible[index]);
  }

  function markActive(row: HTMLElement | undefined, current: boolean) {
    if (!row) return;
    row.tabIndex = current ? 0 : -1;
    row.classList.toggle('is-active', current);
  }

  function setActive(index: number) {
    if (active === index) return;
    markActive(results.row(active), false);
    active = index;
    markActive(results.row(active), true);
  }

  function createRow(option: ComboBoxOption, index: number) {
    const button = doc.createElement('button');
    button.className = 'symbol-item';
    button.type = 'button';
    button.setAttribute('aria-label', option.group ? option.group + ': ' + option.label : option.label);
    renderSelection(button, option);
    markActive(button, index === active);
    button.onpointerenter = () => setActive(index);
    button.onclick = () => selectValue(option.value);
    return button;
  }

  function focusActive() {
    if (!focusPending) return;
    const row = results.row(active);
    if (!row) return;
    focusPending = false;
    row.focus({ preventScroll: true });
  }

  function focusOption(key: string) {
    const next = verticalIndex(key, active, visible.length);
    if (next === undefined) return;
    setActive(next);
    focusPending = true;
    results.reveal(active);
    focusActive();
  }
  function measure() {
    const bounds = trigger.getBoundingClientRect();
    const style = win.getComputedStyle(popup);
    const limit = themePixels(style, '--combobox-max-height', 320);
    const minWidth = Math.max(options.minWidth ?? themePixels(style, '--combobox-min-width', 120), bounds.width);
    const width = Math.max(minWidth, Math.min(options.maxWidth ?? themePixels(style, '--combobox-max-width', 280), list.scrollWidth));
    positionDropdown(popup, bounds, style, {
      width, minWidth, maxHeight: limit,
      estimatedHeight: Math.min(limit, popup.scrollHeight || limit),
      topOffset: themePixels(style, '--overlay-offset', 2),
    });
  }
  function updateStatus() {
    updateOptionStatus(status, more, visible.length, options, t);
  }

  function updateLabels() {
    search.placeholder = options.placeholder ?? t('Select...');
    search.setAttribute('aria-label', search.placeholder);
    list.setAttribute('aria-label', options.ariaLabel ?? search.placeholder);
  }

  function refresh() {
    refreshVersion++;
    searchHeader.hidden = typeof options.showSearch === 'boolean' ? !options.showSearch
      : !options.onQueryChange && options.options.length < 5;
    const text = options.query ?? query;
    if (search.value !== text) search.value = text;
    lastSearch = text;
    const draft = searchHeader.hidden ? '' : search.value;
    searchField.update({});
    const previous = visible[active]?.value ?? options.value;
    visible = draft ? filterOptions(options.options, draft, options.filter) : options.options;
    indexes.clear();
    visible.forEach((option, index) => indexes.set(option.value, index));
    active = indexes.get(previous) ?? indexes.get(options.value) ?? (visible.length ? 0 : -1);
    updateLabels();
    updateStatus();
    results.reset(visible, options.virtualize);
    measure();
  }
  function close(focus = false, notify = true) {
    if (!open) return;
    const dropdown = open;
    open = undefined;
    detachBackdrop?.();
    detachBackdrop = undefined;
    focusPending = false;
    stopScroll?.();
    stopScroll = undefined;
    dropdown.dispose();
    results.clear();
    active = -1;
    visible = [];
    indexes.clear();
    query = options.defaultQuery ?? '';
    backdrop.remove();
    drawTrigger();
    notifyContent();
    if (focus && !trigger.disabled) trigger.focus();
    if (notify) options.onOpenChange?.(false);
  }
  function show() {
    if (open || options.disabled) return;
    open = mountDropdown(trigger, popup, measure);
    stopScroll = attachScrollArea(frame, viewport, { axis: 'y', observeContent: true });
    syncBackdrop();
    const { signal } = open;
    doc.addEventListener(
      'pointerdown',
      (event) => {
        const path = event.composedPath();
        if (!path.includes(trigger) && !path.includes(popup)) close();
      },
      { capture: true, signal },
    );
    refresh();
    drawTrigger();
    if (!searchHeader.hidden) search.focus();
    else results.row(active)?.focus();
    options.onOpenChange?.(true);
  }
  trigger.onclick = () => {
    if (open) close();
    else show();
  };
  trigger.onkeydown = (event) => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      close(true);
      return;
    }
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (open) focusOption(event.key);
    else show();
  };
  popup.onkeydown = (event) => {
    if (event.isComposing || event.defaultPrevented) return;
    if (event.target === search && (event.key === 'Home' || event.key === 'End')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (['Home', 'End', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      focusOption(event.key);
    } else if (event.key === 'Enter' && active >= 0 && event.target !== more) {
      event.preventDefault();
      selectValue(visible[active].value);
    } else if (event.key === 'Tab' && (more.hidden || more.disabled || event.target === more || event.shiftKey))
      close(true);
  };
  let lastSearch = '';
  function changeQuery(value: string) {
    query = value;
    viewport.scrollTop = 0;
    const revision = refreshVersion;
    options.onQueryChange?.(value);
    if (open && revision === refreshVersion) refresh();
    lastSearch = search.value;
  }
  search.oninput = event => { if (!(event as InputEvent).isComposing) changeQuery(search.value); };
  const endComposition = () => changeQuery(search.value);
  search.addEventListener('compositionend', endComposition);
  search.onchange = () => {
    if (search.value !== lastSearch) changeQuery(search.value);
  };
  function update(next: ComboBoxSettings) {
    const focusList = open && list.contains(doc.activeElement);
    const focusSearch = open && doc.activeElement === search;
    const previous = options;
    const locale = next.locale ?? next.localeScope?.locale;
    const localeChanged = locale !== currentLocale;
    options = { ...next };
    currentLocale = locale;
    if (localeChanged) translate = createTranslator(locale);
    syncBackdrop();
    if (scope !== next.localeScope) {
      unsubscribe?.();
      scope = next.localeScope;
      unsubscribe = scope?.subscribe(() => update(options));
    }
    if (options.disabled) close();
    drawTrigger();
    if (!open) {
      notifyContent();
      return;
    }
    if (previous.query !== next.query) viewport.scrollTop = 0;
    if (previous.options !== next.options || previous.query !== next.query || previous.filter !== next.filter ||
        previous.showSearch !== next.showSearch || previous.renderOption !== next.renderOption ||
        previous.virtualize !== next.virtualize || !!previous.onQueryChange !== !!next.onQueryChange) {
      refresh();
      if (focusList || (focusSearch && searchHeader.hidden)) {
        const target = results.row(active) ?? (searchHeader.hidden ? trigger : search);
        target.focus();
      }
      return;
    }
    if (previous.value !== next.value) {
      updateSelection(previous.value);
      updateSelection(next.value);
    }
    const labelsChanged = previous.ariaLabel !== next.ariaLabel || previous.placeholder !== next.placeholder ||
      previous.t !== next.t || localeChanged;
    if (labelsChanged) updateLabels();
    updateStatus();
    if (labelsChanged || previous.value !== next.value || previous.loading !== next.loading ||
        previous.emptyMessage !== next.emptyMessage || !!previous.onLoadMore !== !!next.onLoadMore ||
        previous.minWidth !== next.minWidth || previous.maxWidth !== next.maxWidth ||
        previous.triggerWidth !== next.triggerWidth || previous.triggerHeight !== next.triggerHeight) measure();
    notifyContent();
  }
  update(initial);
  return {
    update,
    measure() {
      if (open) measure();
    },
    dispose() {
      close(false, false);
      searchField.dispose();
      search.removeEventListener('compositionend', endComposition);
      tooltip.dispose();
      unsubscribe?.();
      trigger.remove();
    },
  };
}
