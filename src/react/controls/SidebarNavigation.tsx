/** Mounts the browser sidebar navigation in React and forwards groups and footer. */

import { useControlBinding } from './useNativeControl';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { attachSidebarNavigation, type NavigationGroup, type SidebarNavigationSettings } from '../../dom/sidebarNavigation';
import { useLocale } from '../localization';
import { useNavigationSlots, type NavigationItemProps } from './useNavigationSlots';
import '../../styles/SidebarNavigation.css';

export interface SidebarNavigationProps<T extends string = string>
  extends Omit<SidebarNavigationSettings<T>, 'items' | 'groups' | 'footer' | 't'> {
  items?: readonly NavigationItemProps<T>[];
  groups?: readonly (Omit<NavigationGroup<T>, 'items'> & { items: readonly NavigationItemProps<T>[] })[];
  footer?: ReactNode;
}

export function SidebarNavigation<T extends string>(props: SidebarNavigationProps<T>) {
  const { t } = useLocale();
  const root = useRef<HTMLElement>(null);
  const binding = useControlBinding(attachSidebarNavigation<T>);
  const slots = useNavigationSlots<T>();
  useLayoutEffect(() => {
    const host = root.current!;
    slots.sync(host.ownerDocument, (slot, row) => {
      const settings: SidebarNavigationSettings<T> = {
        ...props, t, footer: slot('footer', props.footer),
        items: props.items?.map(row),
        groups: props.groups?.map(group => ({ ...group, items: group.items.map(row) })),
      };
      binding.render(host, settings);
    });
  }, [binding, props, t]);
  const items = [...(props.items ?? []), ...(props.groups?.flatMap(group => group.items) ?? [])];
  return (
    <>
      <aside ref={root} />
      {slots.portal('footer', props.footer)}
      {items.flatMap(slots.itemPortals)}
    </>
  );
}
