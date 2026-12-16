/** Manages click actions, keyboard navigation, and scroll updates for tab selector. */

import { ControllableValue } from '@fae-suite/core/state';
import { bindHorizontalScroll, horizontalScrollEdges } from '@fae-suite/core/scroll';
import { createOverflowArrow } from './horizontalOverflowScroller';
import { mountElement } from './control';
import { navigationIndex, navigationKey } from '@fae-suite/core/navigation';
import type { LocaleScope } from '@fae-suite/core/locale';
import { createTranslator } from '../localization/locale';
import { bindSelectionIndicator } from './selectionIndicator';
import { createDomId } from '@fae-suite/core';
import { content, type SurfaceContent } from './surfaces';
import { createPanelMotion } from './panelMotion';

export interface TabSelectorItem {
  value: string;
  label: string | Node;
  ariaLabel?: string;
  ariaControls?: string;
  id?: string;
  disabled?: boolean;
  panel?: SurfaceContent;
}

export interface TabSelectorOptions {
  options: readonly TabSelectorItem[];
  value: string;
  onChange(value: string): void;
  ariaLabel?: string;
  className?: string;
  leftOverflowLabel?: string;
  rightOverflowLabel?: string;
  localeScope?: LocaleScope;
  appearance?: 'segmented' | 'line';
  orientation?: 'horizontal' | 'vertical';
  keyboardActivation?: 'automatic' | 'manual';
  shouldFocusWrap?: boolean;
  disabled?: boolean;
  keepPanelsMounted?: boolean;
  animatePanels?: boolean;
}

export function attachTabSelection(list: HTMLElement, change: (value: string) => void, read?: () => TabSelectorOptions) {
  function target(event: Event) {
    const element = event.target as Element | null;
    const tab = element?.closest?.<HTMLButtonElement>('button[data-tab-value]');
    return tab && !tab.disabled && tab.parentElement === list ? tab : undefined;
  }
  function click(event: MouseEvent) {
    const tab = target(event);
    if (tab) change(tab.dataset.tabValue!);
  }
  function keydown(event: KeyboardEvent) {
    const tab = target(event);
    if (!tab || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const enabled = Array.from(list.children).filter((child): child is HTMLButtonElement =>
      child.matches('button[data-tab-value]:enabled'),
    );
    const options = read?.();
    const vertical = options?.orientation === 'vertical';
    const rtl = !vertical && list.ownerDocument.defaultView?.getComputedStyle(list).direction === 'rtl';
    const key = navigationKey(event.key, vertical, rtl);
    const index = enabled.indexOf(tab);
    const next = navigationIndex(key, index, enabled.length, options?.shouldFocusWrap);
    if (next === undefined) return;
    event.preventDefault();
    if (next === index && (key === 'ArrowLeft' || key === 'ArrowRight')) return;
    enabled[next].focus();
    if (options?.keyboardActivation === 'manual') {
      tab.tabIndex = -1;
      enabled[next].tabIndex = 0;
    } else change(enabled[next].dataset.tabValue!);
  }
  list.addEventListener('click', click);
  list.addEventListener('keydown', keydown);
  return () => {
    list.removeEventListener('click', click);
    list.removeEventListener('keydown', keydown);
  };
}

export function attachTabSelector(root: HTMLElement, initial: TabSelectorOptions) {
  const doc = root.ownerDocument;
  const viewport = doc.createElement('div');
  const list = doc.createElement('div');
  const frame = doc.createElement('div');
  const panels = doc.createElement('div');
  const id = createDomId('ui-tabs');
  let serial = 0;
  frame.className = 'ui-horizontal-overflow-scroller app-tab-selector-overflow';
  panels.className = 'ui-tab-selector__panels';
  root.className = 'ui-horizontal-overflow-scroller app-tab-selector-overflow';
  viewport.className = 'ui-horizontal-overflow-scroller__viewport ui-scroll-viewport';
  viewport.dataset.horizontalOverflowViewport = 'true';
  list.className = 'ui-horizontal-overflow-scroller__content app-tab-selector';
  list.setAttribute('role', 'tablist');
  const panelMotion = createPanelMotion(root, panels);
  const buttons = new Map<string, HTMLButtonElement>();
  const bodies = new Map<string, HTMLDivElement>();
  const indicator = bindSelectionIndicator(list);
  let options = initial;
  let scope: LocaleScope | undefined;
  let unsubscribe: (() => void) | undefined;

  const left = createOverflowArrow(viewport, 'left');
  const right = createOverflowArrow(viewport, 'right');
  function overflow() {
    const edges = horizontalScrollEdges(viewport, frame.isConnected ? frame : root);
    left.style.display = options.orientation !== 'vertical' && edges.canScrollLeft ? '' : 'none';
    right.style.display = options.orientation !== 'vertical' && edges.canScrollRight ? '' : 'none';
  }
  function labels() {
    const t = createTranslator(options.localeScope?.locale);
    left.setAttribute('aria-label', options.leftOverflowLabel ?? t('Scroll tabs left'));
    right.setAttribute('aria-label', options.rightOverflowLabel ?? t('Scroll tabs right'));
  }
  function attr(element: HTMLElement, name: string, value?: string) {
    if (value === undefined) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }
  function update(next: TabSelectorOptions) {
    const keys = new Set(next.options.map((item) => item.value));
    if (keys.size !== next.options.length) throw new Error('Tab values must be unique');
    options = next;
    const hasPanels = next.options.some(item => item.panel !== undefined);
    root.className = [hasPanels ? 'ui-tabs' : frame.className, next.className].filter(Boolean).join(' ');
    if (hasPanels && frame.parentNode !== root) {
      frame.append(left, viewport, right);
      root.prepend(frame);
    } else if (!hasPanels && viewport.parentNode !== root) {
      root.prepend(left, viewport, right);
      frame.remove();
    }
    root.dataset.orientation = next.orientation ?? 'horizontal';
    list.dataset.appearance = next.appearance ?? 'segmented';
    list.setAttribute('aria-orientation', next.orientation ?? 'horizontal');
    if (next.disabled) list.setAttribute('aria-disabled', 'true');
    else list.removeAttribute('aria-disabled');
    if (scope !== next.localeScope) {
      unsubscribe?.();
      scope = next.localeScope;
      unsubscribe = scope?.subscribe(labels);
    }
    labels();
    attr(list, 'aria-label', next.ariaLabel);
    for (const [key, tab] of buttons) {
      if (!keys.has(key)) {
        tab.remove();
        buttons.delete(key);
      }
    }
    let index = 0;
    let panelIndex = 0;
    const selectedItem = next.options.find(item => item.value === next.value && !item.disabled);
    const first = selectedItem ?? next.options.find(item => !item.disabled);
    const manualFocus = next.keyboardActivation === 'manual' && list.contains(doc.activeElement)
      ? (doc.activeElement as HTMLElement).dataset.tabValue : undefined;
    const rovingValue = next.options.some(item => item.value === manualFocus && !item.disabled) ? manualFocus : first?.value;
    for (const item of next.options) {
      let tab = buttons.get(item.value);
      if (!tab) {
        tab = doc.createElement('button');
        tab.type = 'button';
        tab.setAttribute('role', 'tab');
        tab.dataset.tabValue = item.value;
        tab.dataset.generatedId = id + '-' + serial++;
        buttons.set(item.value, tab);
      }
      const current = list.children[index++];
      if (current !== tab) list.insertBefore(tab, current ?? null);
      content(tab, item.label);
      tab.disabled = !!item.disabled || !!next.disabled;
      tab.setAttribute('aria-selected', String(item.value === next.value));
      tab.tabIndex = !tab.disabled && item.value === rovingValue ? 0 : -1;
      const tabId = item.id ?? (hasPanels ? tab.dataset.generatedId : undefined);
      attr(tab, 'id', tabId);
      const panelId = item.panel !== undefined ? item.ariaControls ?? tab.dataset.generatedId + '-panel' : undefined;
      attr(tab, 'aria-controls', panelId ?? item.ariaControls);
      attr(tab, 'aria-label', item.ariaLabel);
      if (item.panel !== undefined && (item.value === next.value || next.keepPanelsMounted !== false)) {
        let panel = bodies.get(item.value);
        if (!panel) {
          panel = doc.createElement('div');
          panel.className = 'ui-tab-selector__panel';
          panel.setAttribute('role', 'tabpanel');
          panel.hidden = true;
          panel.tabIndex = 0;
          bodies.set(item.value, panel);
        }
        panel.id = panelId!;
        panel.setAttribute('aria-labelledby', tabId!);
        content(panel, item.panel);
        if (panels.children[panelIndex] !== panel) panels.insertBefore(panel, panels.children[panelIndex] ?? null);
        panelIndex++;
      } else {
        bodies.get(item.value)?.remove();
        bodies.delete(item.value);
      }
    }
    for (const [key, panel] of bodies) if (!keys.has(key)) {
      panel.remove();
      bodies.delete(key);
    }
    if (hasPanels && !panels.parentNode) root.append(panels);
    if (!hasPanels) panels.remove();
    panelMotion.update(next.value, bodies.get(next.value), keys, next.animatePanels);
    const selected = buttons.get(next.value);
    indicator.update(selected);
    if (selected && next.orientation !== 'vertical') {
      const box = selected.getBoundingClientRect(),
        bounds = viewport.getBoundingClientRect();
      if (box.left < bounds.left) viewport.scrollLeft += box.left - bounds.left;
      else if (box.right > bounds.right) viewport.scrollLeft += box.right - bounds.right;
    }
    overflow();
  }
  viewport.append(list);
  root.append(left, viewport, right);
  const unbindWheel = bindHorizontalScroll(viewport, root);

  const detach = attachTabSelection(list, (value) => options.onChange(value), () => options);
  viewport.addEventListener('scroll', overflow);
  const Observer = doc.defaultView?.ResizeObserver;
  const observer = Observer && new Observer(overflow);
  observer?.observe(viewport);
  observer?.observe(list);
  function dispose() {
    panelMotion.dispose();
    observer?.disconnect();
    indicator.dispose();
    unsubscribe?.();
    detach();
    unbindWheel();
    viewport.removeEventListener('scroll', overflow);
    root.replaceChildren();
    buttons.clear();
    bodies.clear();
  }
  try {
    update(initial);
  } catch (error) {
    dispose();
    throw error;
  }
  return { update, dispose };
}

export function createTabSelector(host: HTMLElement, settings: TabSelectorOptions) {
  return mountElement(host, 'div', attachTabSelector, settings);
}

export interface TabsSettings extends Omit<TabSelectorOptions, 'value' | 'onChange'> {
  value?: string;
  defaultValue?: string;
  onChange?(value: string): void;
}

export function activeTabValue<T extends string>(
  items: readonly { value: T; disabled?: boolean }[], preferred?: T,
) {
  return items.find(item => !item.disabled && item.value === preferred)?.value
    ?? items.find(item => !item.disabled)?.value;
}

export function createTabs(host: HTMLElement, initial: TabsSettings) {
  const value = new ControllableValue(initial.defaultValue);
  function selection(settings: TabsSettings): TabSelectorOptions {
    return {
      ...settings,
      appearance: settings.appearance ?? 'line',
      value: activeTabValue(settings.options, value.sync(settings.value)) ?? '',
      onChange(next) {
        if (value.set(next)) view.update(selection(settings));
        settings.onChange?.(next);
      },
    };
  }
  const view = createTabSelector(host, selection(initial));
  return { update(settings: TabsSettings) { view.update(selection(settings)); }, dispose: view.dispose };
}
