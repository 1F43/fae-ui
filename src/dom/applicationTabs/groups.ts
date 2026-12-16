/** Manages expanded state for application tab groups. */

import { createDomId } from '@fae-suite/core';
import type { MenuItem } from '@fae-suite/core/menu';
import { createCommandMenu } from '../contextMenu';
import { showTextInputDialog } from '../dialog/prompt';
import type { Translator } from '../../localization/locale';

export interface ApplicationTabGroup {
  id: string;
  label: string;
  color?: string;
  collapsed?: boolean;
}

interface GroupMember { id: string; groupId?: string }
export interface ApplicationTabGrouping<T extends GroupMember> {
  grouping?: boolean;
  groups?: readonly ApplicationTabGroup[];
  onGroupsChange?(groups: readonly ApplicationTabGroup[], tabs: readonly T[]): void;
}

interface TabBlock<T> { group?: ApplicationTabGroup; tabs: T[] }

function blocksFor<T extends GroupMember>(tabs: readonly T[], groups: readonly ApplicationTabGroup[]) {
  const grouped = new Map(groups.map(group => [group.id, { group, tabs: [] } as TabBlock<T>]));
  const blocks: TabBlock<T>[] = [];
  for (const tab of tabs) {
    const block = tab.groupId && grouped.get(tab.groupId);
    if (block) {
      if (!block.tabs.length) blocks.push(block);
      block.tabs.push(tab);
    } else blocks.push({ tabs: [tab] });
  }
  return blocks;
}

const groupColors = [
  ['Accent', 'var(--accent-color)'],
  ['Blue', 'var(--info-color)'],
  ['Green', 'var(--success-color)'],
  ['Amber', 'var(--warning-color)'],
  ['Red', 'var(--danger-color)'],
] as const;

export function bindApplicationTabGroups<T extends GroupMember>(
  host: HTMLElement,
  read: () => ApplicationTabGrouping<T> & { tabs: readonly T[]; t?: Translator },
  fallback: Translator,
) {
  const menu = createCommandMenu(host);
  const headers = new Map<string, { slot: HTMLElement; button: HTMLButtonElement }>();
  let prompt: ReturnType<typeof showTextInputDialog> | undefined;
  const t = (label: string) => (read().t ?? fallback)(label);

  function closeControls() {
    menu.dispose();
    const current = prompt;
    prompt = undefined;
    current?.close();
  }

  function setMembership(tabId: string, group?: ApplicationTabGroup, moveTo?: string) {
    const { grouping, tabs, groups = [], onGroupsChange } = read();
    const index = tabs.findIndex(tab => tab.id === tabId);
    if (grouping === false || !onGroupsChange || index < 0) return;
    const next = [...tabs];
    const [tab] = next.splice(index, 1);
    const destination = moveTo ? tabs.findIndex(item => item.id === moveTo) : -1;
    const members = group ? next.filter(item => item.groupId === group.id) : [];
    const position = destination >= 0 ? destination
      : members.length ? next.indexOf(members[members.length - 1]) + 1 : index;
    const member = { ...tab };
    if (group) member.groupId = group.id;
    else delete member.groupId;
    next.splice(position, 0, member);
    const nextGroups = group && !groups.some(item => item.id === group.id) ? [...groups, group] : groups;
    onGroupsChange(nextGroups.filter(item => item.id !== tab.groupId || next.some(member => member.groupId === item.id)), next);
  }

  function editName(anchor: HTMLElement, title: string, value: string, save: (name: string) => void) {
    prompt?.close();
    const current = showTextInputDialog(anchor, {
      title, message: t('Choose a name for this tab group.'), inputLabel: t('Group name'),
      value, confirmText: t('Save'),
    });
    prompt = current;
    void current.result.then(name => {
      if (prompt !== current) return;
      prompt = undefined;
      if (name?.trim() && host.isConnected) save(name.trim());
    });
  }

  function changeGroup(id: string, change: Partial<ApplicationTabGroup>) {
    const { tabs, groups = [], onGroupsChange } = read();
    onGroupsChange?.(groups.map(group => group.id === id ? { ...group, ...change } : group), tabs);
  }

  function ungroup(id: string) {
    const { tabs, groups = [], onGroupsChange } = read();
    onGroupsChange?.(groups.filter(group => group.id !== id), tabs.map(tab => {
      if (tab.groupId !== id) return tab;
      const member = { ...tab };
      delete member.groupId;
      return member;
    }));
  }

  function groupMenu(group: ApplicationTabGroup, anchor: HTMLButtonElement): MenuItem[] {
    const { tabs, groups = [] } = read();
    const blocks = blocksFor(tabs, groups);
    const index = blocks.findIndex(block => block.group?.id === group.id);
    const move = (step: number) => {
      const current = read();
      const ordered = blocksFor(current.tabs, current.groups ?? []);
      const from = ordered.findIndex(block => block.group?.id === group.id);
      if (from < 0 || !ordered[from + step]) return;
      ordered.splice(from + step, 0, ordered.splice(from, 1)[0]);
      current.onGroupsChange?.(current.groups ?? [], ordered.flatMap(block => block.tabs));
    };
    return [
      { id: 'rename-group', label: t('Rename group'), run: () => editName(anchor, t('Rename group'), group.label, label => changeGroup(group.id, { label })) },
      { id: 'group-color', type: 'submenu', label: t('Group color'), items: groupColors.map(([label, color]) => ({
        id: label, label: t(label), checked: (group.color ?? groupColors[0][1]) === color, run: () => changeGroup(group.id, { color }),
      })) },
      { id: 'toggle-group', label: t(group.collapsed ? 'Expand group' : 'Collapse group'), run: () => changeGroup(group.id, { collapsed: !group.collapsed }) },
      { id: 'group-earlier', label: t('Move group earlier'), disabled: index <= 0, run: () => move(-1) },
      { id: 'group-later', label: t('Move group later'), disabled: index < 0 || index >= blocks.length - 1, run: () => move(1) },
      { id: 'ungroup', label: t('Ungroup tabs'), run: () => ungroup(group.id) },
    ];
  }

  function header(group: ApplicationTabGroup, count: number) {
    let entry = headers.get(group.id);
    if (!entry) {
      const slot = host.ownerDocument.createElement('span');
      const button = host.ownerDocument.createElement('button');
      slot.className = 'application-tab-control__group-slot';
      slot.dataset.tabGroupHeader = group.id;
      button.className = 'application-tab-control__group';
      button.type = 'button';
      slot.append(button);
      entry = { slot, button };
      headers.set(group.id, entry);
    }
    const { button, slot } = entry;
    button.textContent = group.collapsed ? `${group.label} (${count})` : group.label;
    button.setAttribute('aria-expanded', String(!group.collapsed));
    button.disabled = !read().onGroupsChange;
    slot.style.setProperty('--_tab-group-color', group.color ?? groupColors[0][1]);
    button.onclick = () => changeGroup(group.id, { collapsed: !group.collapsed });
    const anchor = button;
    button.oncontextmenu = event => {
      if (!read().onGroupsChange) return;
      event.preventDefault();
      event.stopPropagation();
      menu.open(groupMenu(group, anchor), group.label, event.clientX, event.clientY);
    };
    button.onkeydown = event => {
      if (event.key !== 'ContextMenu' && !(event.key === 'F10' && event.shiftKey)) return;
      event.preventDefault();
      const bounds = anchor.getBoundingClientRect();
      menu.open(groupMenu(group, anchor), group.label, bounds.left, bounds.bottom);
    };
    return slot;
  }

  return {
    arrange(tabs: readonly T[], activeId: string) {
      const settings = read();
      if (settings.grouping === false && headers.size) closeControls();
      return blocksFor(tabs, settings.grouping === false ? [] : settings.groups ?? []).map(({ group, tabs: members }) => ({
        group, count: members.length,
        tabs: group?.collapsed ? members.filter(tab => tab.id === activeId) : members,
      }));
    },
    items(blocks: readonly (TabBlock<T> & { count: number })[], tabElement: (tab: T) => HTMLElement) {
      const active = new Set<string>();
      const items = blocks.flatMap(({ group, count, tabs }) => {
        const elements = tabs.map(tabElement);
        for (const [index, element] of elements.entries()) {
          if (group) element.dataset.tabGroup = group.id;
          else delete element.dataset.tabGroup;
          element.toggleAttribute('data-group-end', !!group && index === elements.length - 1);
          if (group) element.style.setProperty('--_tab-group-color', group.color ?? groupColors[0][1]);
          else element.style.removeProperty('--_tab-group-color');
        }
        if (!group) return elements;
        active.add(group.id);
        const label = header(group, count);
        label.toggleAttribute('data-group-end', !elements.length);
        return [label, ...elements];
      });
      for (const [id, { slot }] of headers) {
        if (active.has(id)) continue;
        slot.remove();
        headers.delete(id);
      }
      return items;
    },
    tabMenu(tab: T, anchor: HTMLElement): MenuItem[] {
      const { grouping, groups = [], onGroupsChange } = read();
      if (grouping === false || !onGroupsChange) return [];
      const choices: MenuItem[] = [{
        id: 'new-group', label: t('New group'),
        run: () => editName(anchor, t('New tab group'), '', label => {
          setMembership(tab.id, { id: createDomId('tab-group'), label });
        }),
      }, ...groups.filter(group => group.id !== tab.groupId).map(group => ({
        id: group.id, label: group.label, run: () => setMembership(tab.id, group),
      }))];
      return [
        { id: 'move-to-group', type: 'submenu', label: t('Move to group'), items: choices },
        ...groups.some(group => group.id === tab.groupId)
          ? [{ id: 'remove-from-group', label: t('Remove from group'), run: () => setMembership(tab.id) }] : [],
      ];
    },
    moveAcrossGroups(source: T, target: T) {
      const { grouping, groups = [], onGroupsChange } = read();
      if (grouping === false) return false;
      const from = groups.find(group => group.id === source.groupId);
      const to = groups.find(group => group.id === target.groupId);
      if (!onGroupsChange || from === to) return false;
      setMembership(source.id, to, target.id);
      return true;
    },
    dispose() {
      closeControls();
      headers.clear();
    },
  };
}
