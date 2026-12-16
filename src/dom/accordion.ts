/** Manages click actions for accordion. */

import { ControllableValue } from '@fae-suite/core/state';
import { content } from './surfaces';
import { verticalIndex } from '@fae-suite/core/navigation';
import { createDomId } from '@fae-suite/core';
import { attachActionButton } from './actionButton';
import { createCollapse } from './collapse';
import { mountElement } from './control';

export { createAccordionToggle } from './actionButton';

export interface AccordionSettings {
  summary: string | Node;
  content?: string | Node;
  headerActions?: Node;
  arrowPosition?: 'left' | 'right';
  className?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
  disabled?: boolean;
}
export function attachAccordion(root: HTMLElement, initial: AccordionSettings) {
  const doc = root.ownerDocument,
    id = createDomId('ui-accordion');
  const header = doc.createElement('div'),
    button = doc.createElement('button'),
    panel = doc.createElement('div');
  header.className = 'app-accordion__header';
  panel.className = 'app-accordion__content';
  panel.id = id + '-content';
  button.setAttribute('aria-controls', panel.id);
  header.append(button);
  root.append(header);
  const disclosure = (open: boolean) => ({ open, content: panel, className: 'ui-disclosure' });
  const collapse = createCollapse(root, disclosure(initial.open ?? !!initial.defaultOpen));
  const state = new ControllableValue(!!initial.defaultOpen);
  let options = initial,
    extra: Node | undefined;
  const toggle = attachActionButton(button, 'accordion', {});
  function update(next: AccordionSettings) {
    options = next;
    const open = state.sync(next.open);
    root.className = ('app-accordion ' + (next.className ?? '')).trim();
    root.dataset.arrowPosition = next.arrowPosition ?? 'left';
    root.dataset.open = String(open);
    if (!open && panel.contains(doc.activeElement)) button.focus({ preventScroll: true });
    content(panel, next.content);
    collapse.update(disclosure(open));
    if (extra !== next.headerActions) {
      extra?.parentNode?.removeChild(extra);
      extra = next.headerActions;
      if (extra) header.append(extra);
    }
    toggle.update({
      active: open,
      disabled: next.disabled,
      className: 'app-accordion__summary',
      content: next.summary,
      onClick() {
        if (options.disabled) return;
        const nextOpen = !state.value;
        if (state.set(nextOpen)) update(options);
        options.onOpenChange?.(nextOpen);
      },
    });
  }
  update(initial);
  return {
    update,
    dispose() {
      toggle.dispose();
      collapse.dispose();
      header.remove();
    },
  };
}
export const createAccordion = (host: HTMLElement, settings: AccordionSettings) =>
  mountElement(host, 'div', attachAccordion, settings);

export interface AccordionGroupItem extends Omit<AccordionSettings, 'open' | 'defaultOpen' | 'onOpenChange'> {
  id: string;
}

export interface AccordionGroupSettings {
  items: readonly AccordionGroupItem[];
  selectionMode?: 'single' | 'multiple';
  collapsible?: boolean;
  keyboardNavigation?: boolean;
  expandedIds?: ReadonlySet<string>;
  defaultExpandedIds?: readonly string[];
  onExpandedChange?(ids: ReadonlySet<string>, item: AccordionGroupItem): void;
  label?: string;
  className?: string;
}

export function createAccordionGroup(host: HTMLElement, initial: AccordionGroupSettings) {
  return mountElement(host, 'div', (root) => {
    let settings = initial;
    const state = new ControllableValue<ReadonlySet<string>>(new Set(initial.defaultExpandedIds));
    let displayed = new Set<string>();
    const entries = new Map<string, { container: HTMLElement; control: ReturnType<typeof createAccordion> }>();
    root.setAttribute('role', 'group');
    function change(item: AccordionGroupItem, open: boolean) {
      const expanded = new Set(displayed);
      if (!open && settings.collapsible === false && expanded.size <= 1) return;
      if (open) {
        if (settings.selectionMode !== 'multiple') expanded.clear();
        expanded.add(item.id);
      } else expanded.delete(item.id);
      if (state.set(expanded)) update(settings);
      settings.onExpandedChange?.(expanded, item);
    }
    function update(next: AccordionGroupSettings) {
      settings = next;
      root.className = ['app-accordion-group', next.className].filter(Boolean).join(' ');
      if (next.label) root.setAttribute('aria-label', next.label);
      else root.removeAttribute('aria-label');
      const keys = new Set(next.items.map(item => item.id));
      for (const [id, entry] of entries) if (!keys.has(id)) {
        entry.control.dispose();
        entry.container.remove();
        entries.delete(id);
      }
      const expanded = new Set([...state.sync(next.expandedIds)].filter(id => keys.has(id)));
      if (next.selectionMode !== 'multiple' && expanded.size > 1) {
        const first = next.items.find(item => expanded.has(item.id))!;
        expanded.clear();
        expanded.add(first.id);
      }
      if (!expanded.size && next.collapsible === false) {
        const first = next.items.find(item => !item.disabled);
        if (first) expanded.add(first.id);
      }
      state.set(expanded);
      displayed = expanded;
      next.items.forEach((item, index) => {
        let entry = entries.get(item.id);
        const open = expanded.has(item.id);
        const options = { ...item, open, onOpenChange: (value: boolean) => change(item, value) };
        if (entry) entry.control.update(options);
        else {
          const container = root.ownerDocument.createElement('div');
          entry = { container, control: createAccordion(container, options) };
          entries.set(item.id, entry);
        }
        if (root.children[index] !== entry.container) root.insertBefore(entry.container, root.children[index] ?? null);
        entry.container.querySelector('button')?.setAttribute('aria-disabled', String(!!item.disabled ||
          (open && expanded.size === 1 && next.collapsible === false)));
      });
    }
    root.onkeydown = event => {
      if (settings.keyboardNavigation === false || event.isComposing || event.defaultPrevented ||
        event.altKey || event.ctrlKey || event.metaKey ||
        !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
      const headers = [...root.querySelectorAll<HTMLButtonElement>(
        ':scope > div > .app-accordion > .app-accordion__header > .app-accordion__summary:enabled',
      )];
      const index = headers.findIndex(button => button === event.target);
      if (index === -1) return;
      const target = verticalIndex(event.key, index, headers.length);
      if (target === undefined) return;
      event.preventDefault();
      headers[target].focus();
    };
    update(initial);
    return { update, dispose() {
      root.onkeydown = null;
      for (const entry of entries.values()) entry.control.dispose();
      entries.clear();
    } };
  }, initial);
}
