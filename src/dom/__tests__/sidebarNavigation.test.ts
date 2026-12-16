/** Checks that sidebar navigation opens matching groups during search and restores their expansion when cleared. */

import { fireEvent, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { createHamburgerMenu, createSidebarNavigation } from '..';

it('opens matching groups during search and restores their expansion when cleared', () => {
  const host = document.body.appendChild(document.createElement('div'));
  const options = {
    ariaLabel: 'Workspace',
    search: true,
    activeId: 'documents',
    groups: [
      { id: 'docs', label: 'Docs', items: [{ id: 'documents', label: 'Documents', href: '#documents' }] },
      { id: 'old', label: 'Earlier work', defaultExpanded: false, items: [{ id: 'archive', label: 'Archive' }] },
    ],
  };
  const navigation = createSidebarNavigation(host, options);
  try {
    const view = within(host);
    const link = view.getByRole('link', { name: 'Documents' });
    const search = view.getByRole('searchbox');
    const group = view.getByRole('button', { name: 'Earlier work' });
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(group).toHaveAttribute('aria-expanded', 'false');
    fireEvent.input(search, { target: { value: 'archive' } });
    expect(view.getByRole('button', { name: 'Archive' })).toBeVisible();
    expect(link).not.toBeVisible();
    fireEvent.input(search, { target: { value: '' } });
    expect(group).toHaveAttribute('aria-expanded', 'false');
    expect(view.getByRole('link', { name: 'Documents' })).toBe(link);
  } finally {
    navigation.dispose();
    host.remove();
  }
});

it('shows initials in compact navigation only on request and prefers real icons', () => {
  const host = document.body.appendChild(document.createElement('div'));
  const settings = {
    ariaLabel: 'Workspace', compact: true, activeId: 'work', onSelect() {},
    items: [{ id: 'work', label: 'Work' }, { id: 'home', label: 'Home', icon: '⌂' }],
  };
  const menu = createHamburgerMenu(host, settings);
  try {
    const work = host.querySelector('[aria-current]')!;
    expect(work.querySelector('.nav-icon')).toBeNull();
    menu.update({ ...settings, showInitials: true });
    expect(work.querySelector('.nav-icon')).toHaveTextContent('W');
    expect(host.querySelector('[aria-label="Home"] .nav-icon')).toHaveTextContent('⌂');
    menu.update({ ...settings, compact: false });
    expect(work.querySelector('.nav-icon')).toBeNull();
    expect(work).toHaveTextContent('Work');
  } finally {
    menu.dispose();
    host.remove();
  }
});

it('keeps the splitter usable when a trailing sidebar is collapsed', () => {
  const host = document.body.appendChild(document.createElement('div'));
  const onWidthChange = vi.fn();
  const navigation = createSidebarNavigation(host, {
    ariaLabel: 'Workspace', items: [{ id: 'overview', label: 'Overview' }],
    placement: 'end', resizable: true, collapsible: true, minWidth: 120, maxWidth: 280, onWidthChange,
  });
  try {
    const view = within(host);
    const rail = host.firstElementChild!;
    expect(host.querySelector('.sidebar-header')).toBeNull();
    const handle = view.getByRole('separator', { name: 'Resize navigation' });
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(rail).toHaveClass('is-compact');
    const splitter = view.getByRole('separator', { name: 'Resize navigation' });
    fireEvent.pointerDown(splitter, { button: 0, pointerId: 1, clientX: 160 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 128 });
    fireEvent.pointerUp(window, { pointerId: 1 });
    expect(rail).not.toHaveClass('is-compact');
    expect(onWidthChange).toHaveBeenLastCalledWith(152);
    expect(view.getByRole('separator', { name: 'Resize navigation' })).toBe(splitter);
  } finally {
    navigation.dispose();
    host.remove();
  }
});

it.each([createSidebarNavigation, createHamburgerMenu])('supports bottom tab navigation on narrow screens', create => {
  vi.stubGlobal('matchMedia', (media: string) => ({
    matches: media === '(max-width: 760px)', addEventListener() {}, removeEventListener() {},
  }));
  const host = document.body.appendChild(document.createElement('div'));
  const onSelect = vi.fn();
  const options = {
    ariaLabel: 'Workspace', items: [{ id: 'overview', label: 'Overview' }],
    presentation: 'tabs' as const, placement: 'end' as const, mobilePlacement: 'bottom' as const,
    resizable: true, onSelect,
  };
  const navigation = create(host, options);
  try {
    const view = within(host);
    const rail = host.firstElementChild;
    expect(rail).toHaveAttribute('data-navigation-placement', 'bottom');
    expect(rail).toHaveAttribute('data-navigation-axis', 'horizontal');
    expect(host.querySelector('.ui-scroll-area')).toBeNull();
    expect(rail).toHaveAttribute('data-navigation-presentation', 'tabs');
    expect(view.queryByRole('separator')).toBeNull();
    fireEvent.click(view.getByRole('button', { name: 'Overview' }));
    expect(onSelect).toHaveBeenCalledWith('overview');
    navigation.update({ ...options, mobilePlacement: 'inherit' });
    expect(rail).toHaveAttribute('data-navigation-placement', 'end');
    const viewport = host.querySelector('.ui-scroll-area[data-scroll-visibility="always"] > .ui-managed-viewport');
    expect(viewport).toContainElement(view.getByRole('button', { name: 'Overview' }));
    expect(view.getByRole('separator')).toBeVisible();
  } finally {
    navigation.dispose();
    host.remove();
    vi.unstubAllGlobals();
  }
});

it.each([createSidebarNavigation, createHamburgerMenu])('slides connected panels and restores them on disposal', create => {
  const host = document.body.appendChild(document.createElement('div'));
  const panelHost = document.body.appendChild(document.createElement('div'));
  const items = [{ id: 'a', label: 'Overview' }, { id: 'b', label: 'Recent' }];
  const animate = vi.fn(() => ({ cancel: vi.fn() } as unknown as Animation));
  const [first, second] = items.map(item => {
    const panel = panelHost.appendChild(document.createElement('section'));
    panel.dataset.navigationPanel = item.id;
    panel.textContent = item.label;
    panel.animate = animate;
    return panel;
  });
  Object.defineProperty(panelHost, 'clientHeight', { value: 160 });
  const options = { ariaLabel: 'Library', items, activeId: 'a', panelHost, onSelect: vi.fn() };
  const navigation = create(host, options);
  try {
    expect(first.hidden).toBe(false);
    expect(second.hidden).toBe(true);
    expect(animate).not.toHaveBeenCalled();
    navigation.update({ ...options, activeId: 'b' });
    expect(animate).toHaveBeenLastCalledWith([{ translate: '0 160px' }, { translate: '0 0' }], expect.anything());
    expect(first.inert).toBe(true);
    expect(second.hidden).toBe(false);
    navigation.update({ ...options, animatePanels: false });
    expect(first.hidden).toBe(false);
    expect(second.hidden).toBe(true);
    expect(panelHost).not.toHaveAttribute('data-tab-sliding');
    expect(animate).toHaveBeenCalledTimes(2);
  } finally {
    navigation.dispose();
    host.remove();
    panelHost.remove();
  }
  expect(second.hidden).toBe(false);
  expect(second).not.toHaveAttribute('aria-hidden');
});
