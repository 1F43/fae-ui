/** Mounts the browser application tab control in React and forwards anchor ref and close. */

import { usePortalSlots } from './useContentSlots';
import React, { useLayoutEffect, useReducer, useRef, useState } from 'react';
import { useControlBinding } from './useNativeControl';
import { createPortal } from 'react-dom';
import {
  attachApplicationTabs,
  type ApplicationTabActions,
  type ApplicationTabPopupActions,
  type ApplicationTabDefinition,
  type ApplicationTabsSettings,
} from '../../dom/applicationTabs';
import { ContextMenu, type ContextMenuItem } from '../overlays/ContextMenu';
import { useLocale } from '../localization';
import '../../styles/HorizontalOverflowScroller.css';
import '../../styles/ApplicationTabControl.css';

export type { ApplicationTabDefinition, ApplicationTabActions, ApplicationTabGroup, ApplicationTabGrouping } from '../../dom/applicationTabs';

export interface ApplicationTabAddPopupRenderProps {
  anchorRef: React.RefObject<HTMLButtonElement | null>;
  close: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
}

export interface ApplicationTabAddPopup {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  renderTrigger: (props: ApplicationTabAddPopupRenderProps) => React.ReactNode;
  renderPopup: (props: ApplicationTabAddPopupRenderProps) => React.ReactNode;
}

export interface ApplicationTabControlProps<TTab extends ApplicationTabDefinition>
  extends Omit<ApplicationTabsSettings<TTab>, 'getContextMenuItems' | 'openMenu' | 'renderTabAdornment' |
    'addTrigger' | 'addPopup' | 'addPopupControl' | 'renderPanel' | 'configureRenameInput' | 't'> {
  getContextMenuItems?: (tab: TTab, actions: ApplicationTabActions) => ContextMenuItem[];
  renderTabAdornment?: (tab: TTab) => React.ReactNode;
  addTrigger?: React.ReactNode;
  addPopup?: ApplicationTabAddPopup;
  renderPanel?: (tab: TTab, active: boolean) => React.ReactNode;
  renameInputStyle?: React.CSSProperties;
  style?: React.CSSProperties;
}

export function ApplicationTabControl<T extends ApplicationTabDefinition>(props: ApplicationTabControlProps<T>) {
  const { t } = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const binding = useControlBinding(attachApplicationTabs<T>);
  const slots = usePortalSlots();
  const [menu, setMenu] = useState<{
    id: string;
    x: number;
    y: number;
    anchor: HTMLElement;
    items: ContextMenuItem[];
  } | null>(null);
  const popup = useRef<ApplicationTabPopupActions | null>(null);
  const [, refreshPopup] = useReducer((n) => n + 1, 0);
  const open = props.addPopup?.open ?? popup.current?.open ?? false;
  const add = {
    open,
    setOpen: (next: boolean) => popup.current?.setOpen(next),
    close: () => popup.current?.close(),
    anchorRef,
  };
  const adornments = new Map<string, React.ReactNode>();
  const renderAdornment = props.renderTabAdornment;
  if (renderAdornment) {
    for (const tab of props.tabs) {
      const content = renderAdornment(tab);
      if (content != null && typeof content !== 'boolean' && content !== '') adornments.set(tab.id, content);
    }
  }
  useLayoutEffect(() => {
    const el = root.current!;
    slots.sync(el.ownerDocument, (_, slot) => {
      const triggerHost = (props.addPopup || props.addTrigger != null) ? slot('trigger') : undefined,
        popupHost = props.addPopup && slot('popup');
      const settings: ApplicationTabsSettings<T> = {
        ...props,
        t,
        addPopup: undefined,
        addTrigger: props.addTrigger != null ? triggerHost : undefined,
        addPopupControl:
          props.addPopup && triggerHost && popupHost
            ? {
                open: props.addPopup.open,
                onOpenChange(next) {
                  props.addPopup?.onOpenChange?.(next);
                  refreshPopup();
                },
                renderTrigger(actions) {
                  popup.current = actions;
                  return triggerHost;
                },
                renderPopup: () => popupHost,
              }
            : undefined,
        renderPanel: props.renderPanel && ((tab) => slot('panel:' + tab.id)),
        renderTabAdornment: renderAdornment && ((tab) => adornments.has(tab.id) ? slot('adornment:' + tab.id) : null),
        configureRenameInput: (input) => {
          if (props.renameInputStyle) Object.assign(input.style, props.renameInputStyle);
        },
        getContextMenuItems: undefined,
        openMenu: props.getContextMenuItems
          ? (event, tab, actions) => {
              const items = props.getContextMenuItems!(tab, actions);
              if (!items.length) return;
              event.preventDefault();
              event.stopPropagation();
              props.onActivate(tab);
              setMenu({
                id: tab.id,
                x: event.clientX,
                y: event.clientY,
                anchor: event.currentTarget as HTMLElement,
                items,
              });
            }
          : undefined,
      };
      binding.render(el, settings);
    });
  }, [binding, props, open, t]);
  const portals: React.ReactPortal[] = [];
  function portal(key: string, render: () => React.ReactNode) {
    const host = slots.get(key);
    if (host) portals.push(createPortal(render(), host, key));
  }
  for (const tab of props.tabs) {
    const active = tab.id === props.activeTabId;
    if (props.renderPanel && (active || props.keepPanelsMounted !== false))
      portal('panel:' + tab.id, () => props.renderPanel!(tab, active));
    if (adornments.has(tab.id)) portal('adornment:' + tab.id, () => adornments.get(tab.id));
  }
  if (props.addPopup) {
    portal('trigger', () => props.addPopup!.renderTrigger(add));
    if (open) portal('popup', () => props.addPopup!.renderPopup(add));
  } else if (props.addTrigger != null) {
    portal('trigger', () => props.addTrigger);
  }
  return (
    <>
      <div ref={root} style={{ display: props.renderPanel ? undefined : 'flex', ...props.style }} />
      {portals}
      {menu && props.getContextMenuItems && props.tabs.some(tab => tab.id === menu.id && !tab.disabled) && (
        <ContextMenu
          anchorElement={menu.anchor}
          x={menu.x}
          y={menu.y}
          items={menu.items}
          onClose={() => setMenu(null)}
        />
      )}
    </>
  );
}
