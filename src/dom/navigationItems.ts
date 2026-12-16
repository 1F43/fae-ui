/** Manages selection and visibility for navigation items. */

import { content } from './surfaces';
import { attachTooltip } from './tooltip';
import { createSearchInput } from './searchInput';
import { createTranslator, type Translator } from '../localization/locale';

export interface NavigationItem<T extends string = string> {
  id: T;
  label: string;
  icon?: Node | string;
  badge?: Node | string;
  disabled?: boolean;
  href?: string;
  keywords?: string;
}

export interface NavigationOptions<T extends string = string> {
  ariaLabel: string;
  activeId?: T;
  footer?: Node | string;
  search?: boolean | { ariaLabel?: string; placeholder?: string; emptyMessage?: string };
  showIcons?: boolean;
  showInitials?: boolean;
  onSelect?(id: T): void;
  t?: Translator;
}

export function bindNavigationItems<T extends string>(
  host: HTMLElement, options: () => NavigationOptions<T>, compact = () => false,
) {
  const doc = host.ownerDocument;
  const entries = new Map<T, ReturnType<typeof create>>();

  function create(item: NavigationItem<T>) {
    const link = doc.createElement(item.href === undefined ? 'button' : 'a');
    const label = doc.createElement('span'), icon = doc.createElement('span'), badge = doc.createElement('span');
    link.className = 'nav-item';
    label.className = 'nav-label';
    icon.className = 'nav-icon';
    icon.setAttribute('aria-hidden', 'true');
    badge.className = 'nav-badge';
    if (link instanceof doc.defaultView!.HTMLButtonElement) link.type = 'button';
    link.append(label);
    let current = item;
    let active: boolean | undefined;
    const tip = attachTooltip(link, () => compact() && !current.disabled ? current.label : undefined);
    link.onclick = event => {
      if (current.disabled) event.preventDefault();
      else if (current.href === undefined || !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) {
        options().onSelect?.(current.id);
      }
    };
    function decorate(container: HTMLElement, value?: Node | string, before = false) {
      content(container, value);
      if (value == null) container.remove();
      else if (!container.parentNode) {
        if (before) link.prepend(container);
        else link.append(container);
      }
    }
    return {
      link,
      update(next: NavigationItem<T>) {
        current = next;
        const selected = options().activeId === next.id;
        link.classList.toggle('nav-item-active', selected);
        if (active !== selected) link.toggleAttribute('data-selection-motion', active === false && selected);
        active = selected;
        if (selected) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
        if (compact()) link.setAttribute('aria-label', next.label);
        else link.removeAttribute('aria-label');
        if (link instanceof doc.defaultView!.HTMLButtonElement) link.disabled = !!next.disabled;
        else {
          if (next.disabled) {
            link.removeAttribute('href');
            link.setAttribute('aria-disabled', 'true');
          } else {
            link.setAttribute('href', next.href!);
            link.removeAttribute('aria-disabled');
          }
        }
        if (label.textContent !== next.label) label.textContent = next.label;
        const graphic = options().showIcons === false ? undefined : next.icon;
        const initial = !graphic && compact() && options().showInitials ? Array.from(next.label.trim())[0] : undefined;
        decorate(icon, graphic || initial, true);
        decorate(badge, next.badge);
        link.classList.toggle('nav-item--has-icon', icon.parentNode === link);
        tip.update();
      },
      dispose() { tip.dispose(); link.remove(); },
    };
  }

  return {
    update(items: readonly NavigationItem<T>[], query = '', groupLabel = '') {
      const seen = new Set<T>();
      let position = 0;
      for (const item of items) {
        let entry = entries.get(item.id);
        const tag = item.href === undefined ? 'BUTTON' : 'A';
        if (!entry || entry.link.tagName !== tag) {
          entry?.dispose();
          entry = create(item);
          entries.set(item.id, entry);
        }
        seen.add(item.id);
        entry.update(item);
        entry.link.hidden = !!query && ![item.label, item.keywords, groupLabel].join(' ').toLowerCase().includes(query);
        if (host.children[position] !== entry.link) host.insertBefore(entry.link, host.children[position] ?? null);
        position++;
      }
      for (const [id, entry] of entries) if (!seen.has(id)) {
        entry.dispose();
        entries.delete(id);
      }
      return [...entries.values()].some(entry => !entry.link.hidden);
    },
    dispose() {
      for (const entry of entries.values()) entry.dispose();
      entries.clear();
    },
  };
}

const english = createTranslator();
export function bindNavigationSearch(host: HTMLElement, onChange: () => void) {
  const fieldHost = host.ownerDocument.createElement('div');
  fieldHost.className = 'ui-navigation-search';
  const empty = host.ownerDocument.createElement('p');
  empty.className = 'ui-navigation-empty';
  empty.setAttribute('role', 'status');
  empty.hidden = true;
  let query = '';
  let enabled = false;
  let field: ReturnType<typeof createSearchInput> | undefined;
  return {
    get query() { return enabled ? query.trim().toLowerCase() : ''; },
    update(settings: Pick<NavigationOptions, 'search' | 't'>, visible = true) {
      enabled = !!settings.search && visible;
      if (!settings.search) {
        field?.dispose();
        field = undefined;
        fieldHost.remove();
        empty.remove();
        query = '';
        return;
      }
      const text = typeof settings.search === 'object' ? settings.search : {};
      const t = settings.t ?? english;
      const props = {
        type: 'search',
        ariaLabel: text.ariaLabel ?? t('Search navigation'),
        placeholder: text.placeholder ?? t('Search…'),
        value: query,
        onChange(value: string) { query = value; onChange(); },
      };
      if (field) field.update(props);
      else {
        field = createSearchInput(fieldHost, props);
        host.prepend(fieldHost);
        host.append(empty);
      }
      fieldHost.hidden = !enabled;
      const emptyText = text.emptyMessage ?? t('No matching destinations.');
      if (empty.textContent !== emptyText) empty.textContent = emptyText;
    },
    showEmpty(show: boolean) { empty.hidden = !enabled || !show; },
    dispose() {
      field?.dispose();
      fieldHost.remove();
      empty.remove();
    },
  };
}
