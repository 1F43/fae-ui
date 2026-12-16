/** Manages value changes for navigation rail. */

import { ControllableValue } from '@fae-suite/core/state';
import { content as writeContent } from './surfaces';
import { bindNavigationPanels, type NavigationPanelHost } from './navigationPanels';
import { createScrollArea, type ScrollAreaVisibility } from './scrollArea';
import { readSlideTiming } from '@fae-suite/core/motion';
import { createTranslator, type Translator } from '../localization/locale';
import { attachActionButton } from './actionButton';
import { bindOverflow, createOverflowArrow } from './horizontalOverflowScroller';
import { bindNavigationSearch, type NavigationOptions } from './navigationItems';
import { bindNavigationRailResize } from './navigationRailResize';
import { setSurfaceElevation, type SurfaceElevation } from './surfaceElevation';

export interface NavigationRailSettings {
  ariaLabel: string;
  placement?: 'start' | 'end' | 'top' | 'bottom';
  mobilePlacement?: 'inherit' | 'top' | 'bottom';
  panelHost?: NavigationPanelHost;
  animatePanels?: boolean;
  presentation?: 'rail' | 'tabs';
  elevation?: SurfaceElevation;
  collapsible?: boolean;
  compact?: boolean;
  resizable?: boolean;
  width?: number;
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  resizeLabel?: string;
  footer?: Node | string;
  scrollbarVisibility?: ScrollAreaVisibility;
  className?: string;
  onWidthChange?: (width: number | undefined) => void;
  onCompactChange?: (compact: boolean) => void;
  t?: Translator;
}

export interface HamburgerTriggerSettings {
  expandLabel?: string;
  collapseLabel?: string;
  triggerContent?: Node | string;
}

type RailOptions = NavigationRailSettings & HamburgerTriggerSettings & Pick<NavigationOptions, 'search' | 'activeId'>;

export function bindNavigationRail(root: HTMLElement, nav: HTMLElement, initial: RailOptions,
  variant: 'hamburger' | 'sidebar', paintContent: (query: string) => boolean) {
  const doc = root.ownerDocument, win = doc.defaultView!;
  const panels = bindNavigationPanels(root);
  const hamburger = variant === 'hamburger';
  const media = win.matchMedia?.('(max-width: 760px)');
  const english = createTranslator();
  const div = (className: string) => Object.assign(doc.createElement('div'), { className });
  const header = hamburger ? div('sidebar-header') : undefined;
  const toggle = header?.appendChild(doc.createElement('button'));
  const action = toggle && attachActionButton(toggle, 'hamburger', {});
  const searchHost = div('ui-navigation-rail__search');
  const row = div('ui-navigation-rail__row' + (hamburger ? ' ui-hamburger-menu__navigation-row' : ''));
  const footer = div('sidebar-footer');
  const frame = div('ui-horizontal-overflow-scroller ui-navigation-rail__scroller');
  const viewport = div('ui-horizontal-overflow-scroller__viewport ui-navigation-rail__viewport ui-scroll-viewport');
  const content = div('ui-horizontal-overflow-scroller__content');
  const left = createOverflowArrow(viewport, 'left', 160);
  const right = createOverflowArrow(viewport, 'right', 160);
  viewport.dataset.horizontalOverflowViewport = 'true';
  viewport.append(content);
  frame.append(left, viewport, right);
  if (header) root.append(header);
  root.append(searchHost, row);
  const search = bindNavigationSearch(searchHost, paintItems);
  const parent = root.parentElement;
  let options = initial;
  const widthState = new ControllableValue(initial.defaultWidth);
  const compactState = new ControllableValue(false);
  widthState.sync(initial.width);
  compactState.sync(initial.compact);
  let slide: Animation | undefined, settledWidth = 0;
  let stopScroll: (() => void) | undefined;
  let vertical: ReturnType<typeof createScrollArea> | undefined;
  const placement = () => {
    const mobile = options.mobilePlacement ?? (hamburger ? 'top' : 'inherit');
    return media?.matches && mobile !== 'inherit' ? mobile :
      options.placement ?? (options.presentation === 'tabs' ? 'top' : 'start');
  };
  const horizontal = () => placement() === 'top' || placement() === 'bottom';
  const collapsible = () => options.collapsible !== false;
  const compact = () => collapsible() && compactState.value;
  function stopSlide() { slide?.cancel(); slide = undefined; }

  const resize = bindNavigationRailResize(root, () => ({
    options, compact: compact(), collapsible: collapsible(), end: placement() === 'end',
  }), (width, small) => {
    const old = widthState.value;
    widthState.set(width);
    if (small !== undefined) compactState.set(small);
    paint(small !== undefined);
    if (old !== width || width === undefined) options.onWidthChange?.(width);
    if (small !== undefined) options.onCompactChange?.(small);
  }, stopSlide);

  function paintItems() {
    search.showEmpty(!paintContent(search.query));
  }

  function placeNavigation(across: boolean) {
    if (across && nav.parentElement !== content) {
      stopScroll?.();
      vertical = undefined;
      content.append(nav);
      row.replaceChildren(frame);
      stopScroll = bindOverflow(frame, viewport, content, edges => {
        left.hidden = !edges.canScrollLeft;
        right.hidden = !edges.canScrollRight;
      });
    } else if (!across) {
      const settings = { content: nav, axis: 'y' as const, visibility: options.scrollbarVisibility ?? 'always' };
      if (vertical) vertical.update(settings);
      else {
        stopScroll?.();
        row.replaceChildren();
        vertical = createScrollArea(row, settings);
        stopScroll = vertical.dispose;
      }
    }
  }

  const observer = win.ResizeObserver && new win.ResizeObserver(() => {
    if (!horizontal() && !slide) settledWidth = root.getBoundingClientRect().width;
  });
  observer?.observe(root);

  function paint(animate = true) {
    const t = options.t ?? english, small = compact(), across = horizontal();
    const width = widthState.value;
    const resizable = (options.resizable ?? hamburger) && !across;
    const size = across ? '' : small ? 'var(--ui-rail-compact-width)' : width !== undefined ? width + 'px' : '';
    const modeChanged = root.hasAttribute('data-navigation-placement') && root.classList.contains('is-compact') !== small;
    const timing = animate && modeChanged && !across && typeof root.animate === 'function' ? readSlideTiming(root) : undefined;
    const slideFrom = timing?.duration
      ? (!slide && settledWidth) || root.getBoundingClientRect().width : 0;
    if (modeChanged || root.style.width !== size) stopSlide();
    root.className = [hamburger ? 'sidebar ui-hamburger-menu' : 'ui-sidebar-navigation', 'ui-navigation-rail',
      resizable && 'ui-navigation-rail--resizable', resizable && hamburger && 'ui-hamburger-menu--resizable',
      width !== undefined && 'is-resized', small && 'is-compact', options.className].filter(Boolean).join(' ');
    setSurfaceElevation(root, options.elevation);
    if (hamburger) parent?.classList.toggle('ui-hamburger-menu-resize-host', resizable);
    root.dataset.navigationPlacement = placement();
    root.dataset.navigationAxis = across ? 'horizontal' : 'vertical';
    root.dataset.navigationPresentation = options.presentation ?? 'rail';
    if (hamburger) root.setAttribute('aria-label', options.ariaLabel);
    else nav.setAttribute('aria-label', options.ariaLabel);
    root.style.width = root.style.minWidth = root.style.maxWidth = size;
    if (header) header.hidden = !collapsible();
    toggle?.setAttribute('aria-expanded', String(!small));
    action?.update({
      className: 'menu-button',
      label: small ? options.expandLabel ?? t('Expand navigation') : options.collapseLabel ?? t('Collapse navigation'),
      customIcon: options.triggerContent != null, content: options.triggerContent,
      onClick() {
        const next = !compact();
        if (compactState.set(next)) paint();
        options.onCompactChange?.(next);
      },
    });
    left.setAttribute('aria-label', t('Scroll navigation left'));
    right.setAttribute('aria-label', t('Scroll navigation right'));
    placeNavigation(across);
    search.update(options, !small);
    paintItems();
    if (options.footer != null) {
      writeContent(footer, options.footer);
      if (!footer.parentNode) row.after(footer);
    } else footer.remove();
    resize.update(resizable, options.resizeLabel ?? t('Resize navigation'));
    if (slideFrom && timing) {
      const slideTo = settledWidth = root.getBoundingClientRect().width;
      if (slideTo && Math.abs(slideFrom - slideTo) > 1) {
        const frames = [slideFrom, slideTo].map(px => ({ width: px + 'px', minWidth: px + 'px', maxWidth: px + 'px' }));
        const animation = slide = root.animate(frames, timing);
        animation.onfinish = () => { if (slide === animation) slide = undefined; };
      }
    }
  }
  const mediaChange = () => { resize.cancel(); paint(false); };
  media?.addEventListener('change', mediaChange);
  return {
    compact, horizontal,
    update(next: RailOptions) {
      if (next.minWidth !== options.minWidth || next.maxWidth !== options.maxWidth || next.placement !== options.placement) resize.cancel();
      options = next;
      widthState.sync(next.width);
      compactState.sync(next.compact);
      paint();
      panels.update(next.panelHost, next.activeId, next.animatePanels);
    },
    dispose() {
      panels.dispose();
      resize.dispose();
      stopSlide();
      stopScroll?.();
      search.dispose();
      action?.dispose();
      observer?.disconnect();
      media?.removeEventListener('change', mediaChange);
      if (hamburger) parent?.classList.remove('ui-hamburger-menu-resize-host');
      for (const node of [header, searchHost, row, footer]) node?.remove();
    },
  };
}
