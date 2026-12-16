/** Builds expandable navigation groups and associates triggers with their controlled panels. */

import { navigationIndex, navigationKey, verticalIndex } from '@fae-suite/core/navigation';
import { mountElement } from './control';
import { createDropdownChevron, setChevronOpen } from './dropdownChevron';
import { createDomId } from '@fae-suite/core';
import { createNavigationMenuMotion } from './navigationMenuMotion';
import { placeAnchoredMenu, popupSize, type MenuAlignment } from './contextMenuPlacement';
import { setSurfaceElevation, type SurfaceElevation } from './surfaceElevation';

export interface NavigationMenuGroup {
  label: string;
  href?: string;
  current?: boolean;
  links: readonly { label: string; href: string; description?: string }[];
}

export interface NavigationMenuSettings {
  ariaLabel: string;
  groups: readonly NavigationMenuGroup[];
  align?: MenuAlignment;
  elevation?: SurfaceElevation;
  openDelay?: number;
  closeDelay?: number;
}

export function createNavigationMenu(host: HTMLElement, initial: NavigationMenuSettings) {
  return mountElement(host, 'nav', (root) => {
    const doc = root.ownerDocument;
    const view = doc.defaultView!;
    const events = new view.AbortController();
    const signal = events.signal;
    const bar = doc.createElement('div');
    const viewport = doc.createElement('div');
    bar.className = 'ui-navigation-menu__bar';
    viewport.className = 'ui-navigation-menu__viewport';
    root.className = 'ui-navigation-menu';
    root.append(bar, viewport);
    const motion = createNavigationMenuMotion(viewport);
    let expanded = -1;
    let hoverTimer: number | undefined;
    let positionFrame: number | undefined;
    let settings = initial;
    const triggers: HTMLButtonElement[] = [];
    const chevrons: SVGElement[] = [];
    const panels: HTMLUListElement[] = [];

    function cancelHover() {
      view.clearTimeout(hoverTimer);
      hoverTimer = undefined;
    }

    function position() {
      const trigger = triggers[expanded];
      if (!trigger) return;
      const bounds = root.getBoundingClientRect();
      const gap = Number.parseFloat(view.getComputedStyle(viewport).marginTop) || 0;
      const rtl = view.getComputedStyle(root).direction === 'rtl';
      const { x, y, side } = placeAnchoredMenu(
        trigger.getBoundingClientRect(), popupSize(viewport), view, 'bottom', gap, rtl, settings.align,
      );
      viewport.dataset.side = side;
      viewport.style.left = x - bounds.left - root.clientLeft + 'px';
      viewport.style.top = y - bounds.top - root.clientTop - gap + 'px';
    }

    function schedulePosition() {
      if (expanded === -1 || positionFrame !== undefined) return;
      positionFrame = view.requestAnimationFrame(() => {
        positionFrame = undefined;
        position();
      });
    }

    function expand(index: number) {
      cancelHover();
      if (expanded === index) return;
      const previous = expanded;
      if (expanded !== -1) {
        if (panels[expanded].contains(doc.activeElement)) triggers[index === -1 ? expanded : index].focus({ preventScroll: true });
        triggers[expanded].setAttribute('aria-expanded', 'false');
        setChevronOpen(chevrons[expanded], false);
      }
      expanded = index;
      const rtl = view.getComputedStyle(root).direction === 'rtl';
      motion.transition(panels[index], (index > previous ? 1 : -1) * (rtl ? -1 : 1));
      if (index === -1) return;
      triggers[index].setAttribute('aria-expanded', 'true');
      setChevronOpen(chevrons[index], true);
      position();
    }
    function update(next: NavigationMenuSettings) {
      const sameGroups = settings.groups === next.groups && triggers.length;
      settings = next;
      root.setAttribute('aria-label', next.ariaLabel);
      setSurfaceElevation(viewport, next.elevation);
      if (sameGroups) {
        schedulePosition();
        return;
      }
      cancelHover();
      motion.reset();
      expanded = -1;
      bar.replaceChildren();
      viewport.replaceChildren();
      triggers.length = chevrons.length = panels.length = 0;
      next.groups.forEach((group, index) => {
        const button = doc.createElement('button');
        const panel = doc.createElement('ul');
        const chevron = createDropdownChevron(doc);
        button.type = 'button';
        button.setAttribute('aria-expanded', 'false');
        panel.id = createDomId('ui-navigation-panel');
        button.setAttribute('aria-controls', panel.id);
        if (group.href) button.setAttribute('aria-label', group.label + ' links');
        else button.append(group.label);
        button.append(chevron);
        panel.className = 'ui-navigation-menu__panel';
        panel.hidden = true;
        for (const link of group.links) {
          const item = doc.createElement('li');
          const anchor = doc.createElement('a');
          anchor.textContent = link.label;
          anchor.href = link.href;
          if (link.description) {
            const description = doc.createElement('span');
            description.textContent = link.description;
            anchor.append(description);
          }
          item.append(anchor);
          panel.append(item);
        }
        button.onclick = () => expand(expanded === index ? -1 : index);
        button.onpointerenter = event => {
          if (event.pointerType !== 'mouse') return;
          if (expanded !== -1) expand(index);
          else {
            cancelHover();
            hoverTimer = view.setTimeout(() => expand(index), settings.openDelay ?? 200);
          }
        };
        button.onpointerleave = event => {
          if (event.pointerType === 'mouse' && expanded === -1) cancelHover();
        };
        button.onkeydown = event => {
          if (event.defaultPrevented || event.isComposing) return;
          if (event.key === 'ArrowDown') {
            expand(index);
            panel.querySelector('a')?.focus();
          } else {
            const rtl = view.getComputedStyle(root).direction === 'rtl';
            const next = navigationIndex(navigationKey(event.key, false, rtl), index, triggers.length);
            if (next === undefined) return;
            triggers[next].focus();
            if (expanded !== -1) expand(next);
          }
          event.preventDefault();
        };
        panel.onclick = event => {
          if ((event.target as Element).closest('a')) {
            button.focus({ preventScroll: true });
            expand(-1);
          }
        };
        panel.onkeydown = event => {
          if (event.defaultPrevented || event.isComposing) return;
          const links = Array.from(panel.querySelectorAll('a'));
          if (!links.length) return;
          const focused = links.indexOf(doc.activeElement as HTMLAnchorElement);
          const next = verticalIndex(event.key, focused, links.length);
          if (next === undefined) return;
          links[next].focus();
          event.preventDefault();
        };
        triggers.push(button);
        chevrons.push(chevron);
        panels.push(panel);
        if (group.href) {
          const heading = doc.createElement('div');
          heading.className = 'ui-navigation-menu__heading';
          const anchor = doc.createElement('a');
          anchor.href = group.href;
          anchor.textContent = group.label;
          if (group.current) anchor.setAttribute('aria-current', 'page');
          anchor.onpointerenter = button.onpointerenter;
          anchor.onpointerleave = button.onpointerleave;
          anchor.onkeydown = button.onkeydown;
          heading.append(anchor, button);
          bar.append(heading);
        } else bar.append(button);
        viewport.append(panel);
      });
    }
    root.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') cancelHover();
    }, { signal });
    root.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      cancelHover();
      const panel = panels[expanded];
      if (panel && !panel.contains(doc.activeElement)) {
        hoverTimer = view.setTimeout(() => expand(-1), settings.closeDelay ?? 150);
      }
    }, { signal });
    root.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (expanded === -1) {
        cancelHover();
        return;
      }
      triggers[expanded].focus({ preventScroll: true });
      expand(-1);
      event.preventDefault();
      event.stopPropagation();
    }, { signal });
    root.addEventListener('focusout', event => {
      if (!root.contains(event.relatedTarget as Node | null)) expand(-1);
    }, { signal });
    doc.addEventListener('pointerdown', event => {
      if (!root.contains(event.target as Node)) expand(-1);
    }, { signal, capture: true });
    const sizes = view.ResizeObserver && new view.ResizeObserver(schedulePosition);
    sizes?.observe(root);
    sizes?.observe(viewport);
    view.addEventListener('resize', schedulePosition, { signal });
    view.addEventListener('scroll', schedulePosition, { capture: true, passive: true, signal });
    update(initial);
    return {
      update,
      dispose() {
        events.abort();
        cancelHover();
        if (positionFrame !== undefined) view.cancelAnimationFrame(positionFrame);
        sizes?.disconnect();
        motion.reset();
      },
    };
  }, initial);
}
