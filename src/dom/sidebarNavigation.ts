/** Provides navigation group, active ID, and query for sidebar navigation. */

import { createAccordion, type AccordionSettings } from './accordion';
import { mountElement } from './control';
import { bindNavigationRail, type NavigationRailSettings } from './navigationRail';
import {
  bindNavigationItems,
  type NavigationItem, type NavigationOptions,
} from './navigationItems';

export interface NavigationGroup<T extends string = string> {
  id: string;
  label: string;
  items: readonly NavigationItem<T>[];
  defaultExpanded?: boolean;
}

export interface SidebarNavigationSettings<T extends string = string> extends NavigationOptions<T>, NavigationRailSettings {
  items?: readonly NavigationItem<T>[];
  groups?: readonly NavigationGroup<T>[];
}

export function attachSidebarNavigation<T extends string>(root: HTMLElement, initial: SidebarNavigationSettings<T>) {
  const doc = root.ownerDocument;
  const nav = doc.createElement('nav');
  nav.className = 'ui-sidebar-navigation__viewport';
  const list = doc.createElement('div');
  list.className = 'nav-list';
  nav.append(list);
  let options = initial;
  let activeId: T | undefined;
  let query = '';
  const rail = bindNavigationRail(root, nav, initial, 'sidebar', paintLists);
  const rows = bindNavigationItems(list, () => options, rail.compact);
  const groups = new Map<string, ReturnType<typeof createGroup>>();

  function createGroup(group: NavigationGroup<T>) {
    const host = doc.createElement('div');
    const content = doc.createElement('div');
    content.className = 'nav-list';
    const items = bindNavigationItems(content, () => options, rail.compact);
    let preferred = group.defaultExpanded ?? true;
    let summary = group.label;
    let shown = preferred;
    const settings: AccordionSettings = {
      summary, content, open: shown,
      onOpenChange(open) {
        if (query) return;
        preferred = open;
        shown = open;
        accordion.update({ ...settings, open, summary });
      },
    };
    const accordion = createAccordion(host, settings);
    return {
      host,
      update(next: NavigationGroup<T>, changed: boolean) {
        const visible = items.update(next.items, query, next.label);
        host.hidden = !visible;
        if (changed && next.items.some(item => item.id === options.activeId)) preferred = true;
        const expanded = rail.horizontal() || rail.compact() || (query ? visible : preferred);
        if (summary !== next.label || shown !== expanded) {
          summary = next.label;
          shown = expanded;
          accordion.update({ ...settings, summary, open: expanded });
        }
        return visible;
      },
      dispose() {
        items.dispose();
        accordion.dispose();
        host.remove();
      },
    };
  }

  function paintLists(nextQuery: string) {
    query = nextQuery;
    const changed = activeId !== options.activeId;
    activeId = options.activeId;
    let visible = rows.update(options.items ?? [], query);
    list.hidden = !visible;
    const seen = new Set<string>();
    let index = 1;
    for (const group of options.groups ?? []) {
      if (seen.has(group.id)) continue;
      seen.add(group.id);
      let view = groups.get(group.id);
      if (!view) {
        view = createGroup(group);
        groups.set(group.id, view);
      }
      if (nav.children[index] !== view.host) nav.insertBefore(view.host, nav.children[index] ?? null);
      index++;
      if (view.update(group, changed)) visible = true;
    }
    for (const [id, group] of groups) if (!seen.has(id)) {
      group.dispose();
      groups.delete(id);
    }
    return visible;
  }

  function update(next: SidebarNavigationSettings<T>) {
    options = next;
    rail.update(next);
  }
  update(initial);
  return {
    update,
    dispose() {
      rows.dispose();
      for (const group of groups.values()) group.dispose();
      groups.clear();
      rail.dispose();
    },
  };
}

export const createSidebarNavigation = <T extends string>(host: HTMLElement, settings: SidebarNavigationSettings<T>) =>
  mountElement(host, 'aside', attachSidebarNavigation<T>, settings);
