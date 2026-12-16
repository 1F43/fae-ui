/** Projects React labels and content into the browser navigation control. */

import { usePortalSlots, type ContentSlot } from './useContentSlots';
import type { ReactNode } from 'react';
import type { NavigationItem } from '../../dom/navigationItems';

export interface NavigationItemProps<T extends string = string> extends Omit<NavigationItem<T>, 'icon' | 'badge'> {
  icon?: ReactNode;
  badge?: ReactNode;
}

export function useNavigationSlots<T extends string>() {
  const slots = usePortalSlots();
  return {
    sync(doc: Document, update: (slot: ContentSlot, row: (item: NavigationItemProps<T>) => NavigationItem<T>) => void) {
      slots.sync(doc, slot => update(slot, item => ({
        ...item,
        icon: slot('icon:' + item.id, item.icon),
        badge: slot('badge:' + item.id, item.badge),
      })));
    },
    portal: slots.portal,
    itemPortals(item: NavigationItemProps<T>) {
      return [slots.portal('icon:' + item.id, item.icon), slots.portal('badge:' + item.id, item.badge)];
    },
  };
}
