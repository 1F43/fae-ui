/** Mounts the browser hamburger menu in React and forwards footer and trigger content. */

import { useControlBinding } from './useNativeControl';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useNavigationSlots, type NavigationItemProps } from './useNavigationSlots';
import { attachHamburgerMenu, type HamburgerMenuSettings } from '../../dom/hamburgerMenu';
import { useLocale } from '../localization';
import '../../styles/HorizontalOverflowScroller.css';
import '../../styles/Tooltip.css';
import '../../styles/HamburgerMenu.css';

export type HamburgerMenuItem<T extends string = string> = NavigationItemProps<T>;

export interface HamburgerMenuProps<T extends string = string>
  extends Omit<HamburgerMenuSettings<T>, 'items' | 'footer' | 'triggerContent' | 't'> {
  items: readonly HamburgerMenuItem<T>[];
  footer?: ReactNode;
  triggerContent?: ReactNode;
}

export function HamburgerMenu<T extends string>(props: HamburgerMenuProps<T>) {
  const { t } = useLocale();
  const root = useRef<HTMLElement>(null);
  const binding = useControlBinding(attachHamburgerMenu<T>);
  const slots = useNavigationSlots<T>();
  useLayoutEffect(() => {
    const host = root.current!;
    slots.sync(host.ownerDocument, (slot, row) => {
      const settings: HamburgerMenuSettings<T> = {
        ...props,
        t,
        triggerContent: slot('trigger', props.triggerContent),
        footer: slot('footer', props.footer),
        items: props.items.map(row),
      };
      binding.render(host, settings);
    });
  }, [binding, props, t]);
  return (
    <>
      <aside ref={root} />
      {slots.portal('trigger', props.triggerContent)}
      {slots.portal('footer', props.footer)}
      {props.items.flatMap(slots.itemPortals)}
    </>
  );
}
