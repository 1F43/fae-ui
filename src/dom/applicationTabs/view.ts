/** Mounts application tabs and manages selection, editing, and overflow. */

import { createDomId } from '@fae-suite/core';
import { bindHorizontalScroll, horizontalScrollEdges } from '@fae-suite/core/scroll';
import { createOverflowArrow } from '../horizontalOverflowScroller';
import { attachScrollArea } from '../scrollArea';
import { mountElement } from '../control';
import { content } from '../surfaces';
import { navigationIndex, navigationKey } from '@fae-suite/core/navigation';
import { attachInlineRename } from '@fae-suite/core/tabs';
import type { MenuItem } from '@fae-suite/core/menu';
import { createCommandMenu } from '../contextMenu';
import { createTranslator } from '../../localization/locale';
import { applicationTabLayout, arrangeApplicationTabs } from './arrangement';
import { bindApplicationTabRows } from './rows';
import { bindApplicationTabGroups } from './groups';
import { createApplicationTabGroupMotion } from './groupMotion';
import { bindApplicationTabOutline } from './outline';
import { bindApplicationTabReorder } from './reorder';
import { createPanelMotion } from '../panelMotion';
import { CloseIcon } from '../icons/navigation';
import { renderIcon } from '../renderIcon';

import type { ApplicationTabDefinition, ApplicationTabActions, ApplicationTabPopupActions, ApplicationTabsSettings, Predicate } from './types';

function allowed<T>(predicate: Predicate<T> | undefined, tab: T) {
  return typeof predicate === 'function' ? predicate(tab) : predicate !== false;
}

export function attachApplicationTabs<T extends ApplicationTabDefinition>(
  root: HTMLElement,
  initial: ApplicationTabsSettings<T>,
) {
  const doc = root.ownerDocument;
  const prefix = createDomId('application-tab') + '-';
  const div = (name: string) => {
    const el = doc.createElement('div');
    el.className = name;
    return el;
  };
  const frame = div('ui-horizontal-overflow-scroller application-tab-control__overflow');
  const viewport = div('ui-horizontal-overflow-scroller__viewport ui-scroll-viewport');
  viewport.dataset.horizontalOverflowViewport = 'true';
  const list = div('ui-horizontal-overflow-scroller__content application-tab-control__strip');
  list.setAttribute('role', 'tablist');
  const panels = div('application-tab-control__panels');
  const panelMotion = createPanelMotion(root, panels);
  const menu = createCommandMenu(root);
  let options = initial;
  let displayed: readonly T[] = [];
  let stripItems: readonly HTMLElement[] = [];
  let visualOrder: readonly T[] = [];
  let focusableId: string | undefined;
  const canReorder = () => !!options.onReorder && options.reorderable !== false;
  let menuTab: string | undefined;
  const english = createTranslator();
  const groups = bindApplicationTabGroups<T>(root, () => options, english);
  const groupMotion = createApplicationTabGroupMotion(frame, viewport);
  const outline = bindApplicationTabOutline(frame, viewport);
  const reorder = bindApplicationTabReorder(list, viewport, () => applicationTabLayout(options), (source, target) => {
    const from = displayed.find(tab => entries.get(tab.id)?.el === source);
    const to = displayed.find(tab => entries.get(tab.id)?.el === target);
    if (from && to && canReorder() && !groups.moveAcrossGroups(from, to)) options.onReorder?.(from.id, to.id);
  });
  let trigger: Node | undefined, popup: Node | undefined;
  let internalOpen = false;
  const popupActions: ApplicationTabPopupActions = {
    get open() {
      return options.addPopupControl?.open ?? internalOpen;
    },
    setOpen(open) {
      const control = options.addPopupControl;
      if (!control) return;
      if (control.open === undefined) {
        internalOpen = open;
        paintAddPopup();
        overflow();
      }
      control.onOpenChange?.(open);
    },
    close() {
      popupActions.setOpen(false);
    },
  };
  function paintAddPopup() {
    const control = options.addPopupControl;
    const nextTrigger = control ? control.renderTrigger(popupActions) : options.addTrigger;
    const nextPopup = control
      ? popupActions.open
        ? control.renderPopup(popupActions)
        : undefined
      : options.addPopup;
    if (trigger !== nextTrigger) {
      trigger?.parentNode?.removeChild(trigger);
      trigger = nextTrigger;
      if (trigger) list.append(trigger);
    }
    if (popup !== nextPopup) {
      popup?.parentNode?.removeChild(popup);
      popup = nextPopup;
      if (popup) {
        if (popup instanceof doc.defaultView!.HTMLElement) {
          popup.classList.add(popup.style.display === 'contents' ? 'application-tab-control__popup-slot' : 'application-tab-control__popup');
        }
        frame.after(popup);
      }
    }
  }
  const left = createOverflowArrow(viewport, 'left');
  const right = createOverflowArrow(viewport, 'right');
  function overflow() {
    const layout = applicationTabLayout(options);
    if (layout !== 'scroll') {
      left.style.display = right.style.display = 'none';
      if (usesRows()) {
        const tabs = new Map<HTMLElement, T>(displayed.map(tab => [entries.get(tab.id)!.el, tab]));
        visualOrder = rows.update(stripItems, trigger, entries.get(options.activeTabId)?.el, {
          bottom: options.placement === 'bottom', stacked: layout === 'stack', attachSelected: attachesSelectedRow(),
        }).flatMap(node => {
          const tab = tabs.get(node);
          return tab ? [tab] : [];
        });
      }
      if (options.appearance === 'attached' && options.renderPanel &&
        options.placement !== 'start' && options.placement !== 'end') {
        const selected = entries.get(options.activeTabId)?.el.getBoundingClientRect();
        const strip = list.getBoundingClientRect();
        const gap = !selected ? Infinity : options.placement === 'bottom'
          ? selected.top - strip.top : strip.bottom - selected.bottom;
        root.toggleAttribute('data-panel-edge', !!selected?.height && gap < selected.height / 2);
      } else root.removeAttribute('data-panel-edge');
      paintBrowserSeam();
      return;
    }
    root.removeAttribute('data-panel-edge');
    const edges = horizontalScrollEdges(viewport, frame);
    left.style.display = edges.canScrollLeft ? '' : 'none';
    right.style.display = edges.canScrollRight ? '' : 'none';
    paintBrowserSeam();
  }
  const rows = bindApplicationTabRows(list, overflow);
  function attachesSelectedRow() {
    if (!options.renderPanel || options.placement === 'start' || options.placement === 'end') return false;
    const layout = applicationTabLayout(options);
    if (options.appearance === 'browser') return layout !== 'scroll';
    return layout === 'wrap' && options.appearance === 'attached' && options.selectedRowAtPanel === true;
  }
  function usesRows() {
    return attachesSelectedRow() ||
      (applicationTabLayout(options) === 'wrap' && options.grouping !== false && !!options.groups?.length);
  }
  function paintBrowserSeam() {
    if (options.appearance !== 'browser' || !options.renderPanel ||
      options.placement === 'start' || options.placement === 'end') {
      outline.hide();
      return;
    }
    outline.update(entries.get(options.activeTabId)?.el, options.placement === 'bottom');
  }
  function revealSelectedTab() {
    const selected = entries.get(options.activeTabId)?.el;
    if (!selected || !viewport.clientWidth) return;
    const visible = viewport.getBoundingClientRect();
    const tab = selected.getBoundingClientRect();
    const rtl = viewport.matches(':dir(rtl)');
    const spacing = doc.defaultView!.getComputedStyle(viewport);
    const left = visible.left + (Number.parseFloat(spacing.scrollPaddingLeft) || 0);
    const right = visible.right - (Number.parseFloat(spacing.scrollPaddingRight) || 0);
    const near = rtl ? tab.right - right : tab.left - left;
    const far = rtl ? tab.left - left : tab.right - right;
    if (rtl ? near > 0 : near < 0) viewport.scrollLeft += near;
    else if (rtl ? far < 0 : far > 0) viewport.scrollLeft += far;
  }
  viewport.append(list);
  frame.append(left, viewport, right);
  const unbindWheel = bindHorizontalScroll(viewport, frame);
  let unbindSideScroll: (() => void) | undefined;
  root.append(frame);
  viewport.addEventListener('scroll', overflow);
  const Observer = doc.defaultView?.ResizeObserver;
  const observer = Observer && new Observer(overflow);
  observer?.observe(viewport);
  observer?.observe(list);

  function mountTab(first: T) {
    let tab = first;
    let closing = false;
    let disposed = false;
    const el = div('application-tab-control__tab');
    el.setAttribute('role', 'tab');
    el.dataset.contextMenuTrigger = 'true';
    const label = doc.createElement('span'),
      adornment = doc.createElement('span');
    label.className = 'application-tab-control__label';
    adornment.className = 'application-tab-control__adornment';
    const close = doc.createElement('button');
    close.type = 'button';
    close.tabIndex = -1;
    close.className = 'application-tab-control__close';
    close.append(renderIcon(doc, CloseIcon({ size: 'var(--icon-size)' })));
    let input: HTMLInputElement | undefined, detach: (() => void) | undefined;
    let panel: HTMLElement | undefined;
    const canClose = () =>
      !disposed && !tab.disabled &&
      !!options.onRequestClose &&
      options.tabs.length > (options.minimumTabCount ?? 1) &&
      allowed(options.canClose, tab);
    const canRename = () => !disposed && !tab.disabled && !!options.onRename && allowed(options.canRename, tab);
    const canMove = () => !disposed && !tab.disabled && !!options.onMoveToNewWindow && allowed(options.canMoveToNewWindow, tab);
    function moveBy(step: number) {
      const target = reorderNeighbor(step);
      if (target && !groups.moveAcrossGroups(tab, target)) options.onReorder?.(tab.id, target.id);
    }
    function reorderNeighbor(step: number) {
      if (!canReorder() || tab.disabled) return;
      const order = options.grouping !== false && options.groups?.length ? displayed : options.tabs;
      const index = order.findIndex(item => item.id === tab.id);
      for (let i = index + step; i >= 0 && i < order.length; i += step) {
        if (!order[i].disabled) return order[i];
      }
    }
    function actionLabel(action: 'rename' | 'close' | 'moveToNewWindow') {
      return (
        options.labels?.[action] ??
        (options.t ?? english)({ rename: 'Rename', close: 'Close', moveToNewWindow: 'Move to new window' }[action])
      );
    }
    function named(action: 'rename' | 'close') {
      return (options.t ?? english)('{action} {label}', { action: actionLabel(action), label: tab.label });
    }
    function beginRename() {
      if (input || !canRename()) return;
      input = doc.createElement('input');
      input.value = tab.label;
      input.className = 'application-tab-control__rename';
      input.setAttribute('aria-label', named('rename'));
      options.configureRenameInput?.(input);
      const field = input;
      const resize = () => {
        field.style.width = Math.max(60, field.value.length * 8) + 'px';
      };
      resize();
      field.oninput = resize;
      field.onclick = (event) => event.stopPropagation();
      el.replaceChildren(field);
      el.removeAttribute('data-tab-reorder');
      detach = attachInlineRename(field, (name) => {
        detach?.();
        input = undefined;
        field.remove();
        paint(tab);
        if (doc.activeElement === doc.body) el.focus();
        if (name && name !== tab.label && canRename()) options.onRename?.(tab, name);
      });
    }
    const actions: ApplicationTabActions = {
      beginRename,
      close() {
        if (closing || !canClose()) return;
        const requested = tab;
        const onError = options.onCloseError;
        closing = true;
        close.disabled = true;
        function finish() {
          closing = false;
          close.disabled = false;
          el.removeAttribute('aria-busy');
        }
        try {
          const result = options.onRequestClose!(requested);
          if (!result || typeof result.then !== 'function') return finish();
          el.setAttribute('aria-busy', 'true');
          void result.then(finish, error => {
            finish();
            if (onError) onError(requested, error);
            else if (doc.defaultView?.reportError) doc.defaultView.reportError(error);
            else console.error(error);
          });
        } catch (error) {
          finish();
          if (onError) onError(requested, error);
          else throw error;
        }
      },
      moveToNewWindow() {
        if (canMove()) options.onMoveToNewWindow?.(tab);
      },
    };
    close.onclick = (event) => {
      event.stopPropagation();
      actions.close();
    };
    el.onclick = () => {
      if (!tab.disabled) options.onActivate(tab);
    };
    el.ondblclick = beginRename;
    el.oncontextmenu = (event) => {
      if (tab.disabled) return;
      const defaults: MenuItem[] = [];
      if (canRename()) defaults.push({ id: 'rename', label: actionLabel('rename'), run: beginRename });
      if (canMove())
        defaults.push({ id: 'move', label: actionLabel('moveToNewWindow'), run: actions.moveToNewWindow });
      const t = options.t ?? english;
      if (reorderNeighbor(-1)) defaults.push({ id: 'move-earlier', label: t('Move earlier'), run: () => moveBy(-1) });
      if (reorderNeighbor(1)) defaults.push({ id: 'move-later', label: t('Move later'), run: () => moveBy(1) });
      defaults.push(...groups.tabMenu(tab, el));
      if (canClose())
        defaults.push({ id: 'close', label: actionLabel('close'), run: actions.close, destructive: true });
      if (options.openMenu) {
        options.openMenu(event, tab, actions, defaults);
        return;
      }
      const items = options.getContextMenuItems?.(tab, actions) ?? defaults;
      if (!items.length) return;
      event.preventDefault();
      event.stopPropagation();
      options.onActivate(tab);
      menuTab = tab.id;
      menu.open(items, tab.label, event.clientX, event.clientY);
    };
    el.onkeydown = (event) => {
      if (event.target !== el || tab.disabled || event.defaultPrevented || event.isComposing) return;
      if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
        event.preventDefault();
        const rect = el.getBoundingClientRect();
        el.dispatchEvent(
          new doc.defaultView!.MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
            clientX: rect.left,
            clientY: rect.bottom,
          }),
        );
        return;
      }
      const key = navigationKey(event.key, applicationTabLayout(options) === 'stack', root.matches(':dir(rtl)'));
      if (event.altKey && event.shiftKey && (key === 'ArrowLeft' || key === 'ArrowRight') && canReorder()) {
        event.preventDefault();
        moveBy(key === 'ArrowLeft' ? -1 : 1);
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const enabled = visualOrder.filter((item) => !item.disabled);
      const current = enabled.findIndex(item => item.id === tab.id);
      const index = navigationIndex(key, current, enabled.length, options.shouldFocusWrap);
      if (index !== undefined) {
        event.preventDefault();
        if (index === current && (key === 'ArrowLeft' || key === 'ArrowRight')) return;
        const target = enabled[index];
        if (options.activationMode !== 'manual') options.onActivate(target);
        const targetElement = entries.get(target.id)?.el;
        if (targetElement) {
          if (options.activationMode === 'manual') {
            el.tabIndex = -1;
            targetElement.tabIndex = 0;
          }
          targetElement.focus();
        }
      } else if (event.key === 'F2') {
        event.preventDefault();
        beginRename();
      } else if (event.key === 'Delete' && canClose()) {
        event.preventDefault();
        actions.close();
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        options.onActivate(tab);
      }
    };
    function paint(next: T) {
      tab = next;
      const active = tab.id === options.activeTabId;
      el.className = [
        'application-tab-control__tab',
        active && 'is-selected',
        typeof options.tabClassName === 'function' ? options.tabClassName(tab, active) : options.tabClassName,
      ]
        .filter(Boolean)
        .join(' ');
      el.tabIndex = focusableId === tab.id ? 0 : -1;
      el.setAttribute('aria-selected', String(active));
      el.setAttribute('aria-label', tab.label);
      if (tab.disabled) el.setAttribute('aria-disabled', 'true');
      else el.removeAttribute('aria-disabled');
      el.toggleAttribute('data-tab-reorder', canReorder() && !input && !tab.disabled);
      if (input && !canRename()) {
        detach?.();
        input.remove();
        input = undefined;
      }
      if (!input) {
        if (label.parentNode !== el) el.prepend(label);
        content(label, tab.label);
        const extra = options.renderTabAdornment?.(tab);
        if (extra != null) {
          content(adornment, extra);
          if (adornment.parentNode !== el) label.after(adornment);
        } else adornment.remove();
        if (canClose()) {
          close.setAttribute('aria-label', named('close'));
          if (close.parentNode !== el) el.append(close);
        } else close.remove();
      }
      if (options.renderPanel && (active || options.keepPanelsMounted !== false)) {
        if (!panel) {
          panel = div('');
          panel.setAttribute('role', 'tabpanel');
          panel.hidden = true;
          panels.append(panel);
        }
        panel.id = el.id + '-panel';
        el.setAttribute('aria-controls', panel.id);
        panel.className = ('application-tab-control__panel ' + (options.panelClassName ?? '')).trim();
        panel.setAttribute('aria-labelledby', el.id);
        content(panel, options.renderPanel(tab, active));
      } else {
        el.removeAttribute('aria-controls');
        panel?.remove();
        panel = undefined;
      }
    }
    return {
      el,
      get panel() { return panel; },
      paint,
      dispose() {
        disposed = true;
        detach?.();
        el.remove();
        panel?.remove();
      },
    };
  }
  const entries = new Map<string, ReturnType<typeof mountTab>>();
  let serial = 0;
  let activeTabId: string | undefined;
  let groupVisibility = '';
  function update(next: ApplicationTabsSettings<T>) {
    const ids = new Set(next.tabs.map((tab) => tab.id));
    if (ids.size !== next.tabs.length) throw new Error('Application tab IDs must be unique');
    const nextGroupVisibility = next.grouping === false || !next.groups?.length ? '' :
      JSON.stringify(next.groups.map(({ id, collapsed }) => [id, !!collapsed]));
    const groupVisibilityChanged = groupVisibility !== nextGroupVisibility;
    const finishGroupMotion = groupVisibilityChanged ? groupMotion.begin(stripItems) : undefined;
    groupVisibility = nextGroupVisibility;
    const groupingDisabled = options.grouping !== false && next.grouping === false;
    if (!next.addPopupControl) internalOpen = false;
    options = next;
    const blocks = groups.arrange(arrangeApplicationTabs(next.tabs, next.activeTabId, next.selectedFirst), next.activeTabId);
    displayed = blocks.flatMap(block => block.tabs);
    visualOrder = displayed;
    const currentFocus = doc.activeElement?.closest('[role="tab"]');
    const focusedTab = next.activationMode === 'manual'
      ? displayed.find(tab => !tab.disabled && entries.get(tab.id)?.el === currentFocus)
      : undefined;
    focusableId = (focusedTab ?? displayed.find(tab => tab.id === next.activeTabId && !tab.disabled)
      ?? displayed.find(tab => !tab.disabled))?.id;
    const selectionChanged = activeTabId !== next.activeTabId;
    activeTabId = next.activeTabId;
    if (menuTab && (groupingDisabled || !next.tabs.some((tab) => tab.id === menuTab && !tab.disabled))) {
      menu.dispose();
      menuTab = undefined;
    }
    root.className = [
      'application-tab-control',
      !next.renderPanel && 'application-tab-control--strip-only',
      next.className,
    ]
      .filter(Boolean)
      .join(' ');
    list.className = (
      'ui-horizontal-overflow-scroller__content application-tab-control__strip ' + (next.tabListClassName ?? '')
    ).trim();
    const appearance = next.appearance ?? 'underline';
    const layout = applicationTabLayout(next);
    const enteringBrowserScroll = appearance === 'browser' && layout === 'scroll' &&
      (root.dataset.appearance !== appearance || root.dataset.layout !== layout);
    root.dataset.appearance = appearance;
    root.dataset.layout = layout;
    root.dataset.placement = next.placement ?? 'top';
    if (next.placement === 'start' || next.placement === 'end') {
      unbindSideScroll ??= attachScrollArea(frame, viewport, { axis: 'y', observeContent: true });
    } else if (unbindSideScroll) {
      unbindSideScroll();
      unbindSideScroll = undefined;
      viewport.scrollTop = 0;
    }
    root.dataset.orientation = root.dataset.layout === 'stack' ? 'vertical' : 'horizontal';
    list.setAttribute('aria-orientation', root.dataset.layout === 'stack' ? 'vertical' : 'horizontal');
    frame.style.cssText = next.renderPanel || root.dataset.layout !== 'scroll'
      ? ''
      : 'flex:1 1 0%;height:auto;min-height:0;max-height:none;align-self:stretch';
    const t = next.t ?? english;
    left.setAttribute('aria-label', t('Scroll tabs left'));
    right.setAttribute('aria-label', t('Scroll tabs right'));
    list.setAttribute('aria-label', next.ariaLabel ?? t('Application tabs'));
    const focused = doc.activeElement;
    const hadTabFocus = list.contains(focused);
    const manageRows = usesRows();
    if (!manageRows) rows.reset();
    for (const [id, entry] of entries)
      if (!ids.has(id)) {
        entry.dispose();
        entries.delete(id);
      }
    const visibleIds = new Set(displayed.map(tab => tab.id));
    for (const tab of next.tabs) {
      let entry = entries.get(tab.id);
      if (!entry) {
        entry = mountTab(tab);
        entry.el.id = prefix + serial++;
        entries.set(tab.id, entry);
      }
      if (!visibleIds.has(tab.id)) entry.el.remove();
      entry.paint(tab);
    }
    stripItems = groups.items(blocks, tab => entries.get(tab.id)!.el);
    if (!manageRows) stripItems.forEach((item, index) => {
      if (list.children[index] !== item) list.insertBefore(item, list.children[index] ?? null);
    });
    paintAddPopup();
    if (next.renderPanel && !panels.parentNode) root.append(panels);
    if (!next.renderPanel) panels.remove();
    panelMotion.update(next.activeTabId, entries.get(next.activeTabId)?.panel, ids, next.animatePanels);
    if (hadTabFocus && doc.activeElement === doc.body) {
      if (focused instanceof doc.defaultView!.HTMLElement && list.contains(focused)) focused.focus({ preventScroll: true });
      else list.querySelector<HTMLElement>('[role="tab"][tabindex="0"]')?.focus({ preventScroll: true });
    }
    overflow();
    reorder.validate();
    if (appearance === 'browser' && layout === 'scroll' &&
      (selectionChanged || enteringBrowserScroll || groupVisibilityChanged)) revealSelectedTab();
    finishGroupMotion?.(stripItems, appearance === 'browser' ? entries.get(activeTabId)?.el : undefined);
  }
  function dispose() {
    panelMotion.dispose();
    observer?.disconnect();
    reorder.dispose();
    groups.dispose();
    groupMotion.cancel();
    rows.dispose();
    unbindWheel();
    unbindSideScroll?.();
    viewport.removeEventListener('scroll', overflow);
    for (const entry of entries.values()) entry.dispose();
    entries.clear();
    menu.dispose();
    popup?.parentNode?.removeChild(popup);
    frame.remove();
    panels.remove();
  }
  try {
    update(initial);
  } catch (error) {
    dispose();
    throw error;
  }
  return { update, dispose };
}

export function createApplicationTabs<T extends ApplicationTabDefinition>(
  host: HTMLElement,
  options: ApplicationTabsSettings<T>,
) {
  return mountElement(host, 'div', attachApplicationTabs<T>, options);
}
