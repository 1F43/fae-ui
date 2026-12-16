/** Provides portals for menu icons. */

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { ContextMenuEntry } from '../../dom/contextMenu';

type MenuIcon = Node | ReactNode;

export function mapMenuIcons(items: readonly ContextMenuEntry<MenuIcon>[], doc?: Document, primary?: MenuIcon) {
  const portals: ReactNode[] = [];
  function slot(icon: MenuIcon) {
    if (icon == null || !doc) return undefined;
    if (typeof icon === 'object' && 'nodeType' in icon) return icon;
    const host = doc.createElement('span');
    host.style.display = 'contents';
    portals.push(createPortal(icon, host, String(portals.length)));
    return host;
  }
  function entries(list: readonly ContextMenuEntry<MenuIcon>[]): ContextMenuEntry[] {
    return list.map(({ icon, submenu, ...item }) => ({
      ...item, icon: slot(icon), submenu: submenu && entries(submenu),
    }));
  }
  return { items: entries(items), icon: typeof primary === 'string' ? primary : slot(primary), portals };
}
