/** Checks that hamburger menu scrolls the desktop rail in a ScrollArea without ribbon controls. */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HamburgerMenu } from '../HamburgerMenu';

describe('HamburgerMenu', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function useViewport(mobile: boolean, reducedMotion = false) {
    vi.stubGlobal('matchMedia', vi.fn((media: string) => ({
      matches: media === '(max-width: 760px)' ? mobile : media === '(prefers-reduced-motion: reduce)' && reducedMotion,
      media,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })));
  }

  it('scrolls the desktop rail in a ScrollArea without ribbon controls', () => {
    useViewport(false);
    render(
      <HamburgerMenu
        ariaLabel="Navigation"
        items={[{ id: 'documents', label: 'Documents & agreements' }]}
        activeId="documents"
        onSelect={() => undefined}
      />,
    );

    const nav = screen.getByRole('navigation');
    expect(nav.parentElement).toHaveClass('ui-managed-viewport');
    expect(nav.closest('.ui-scroll-area')).toHaveAttribute('data-scroll-visibility', 'always');
    expect(nav.closest('.ui-hamburger-menu__navigation-row')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Scroll navigation left' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Scroll navigation right' })).not.toBeInTheDocument();
  });

  it('uses compact content-width tabs in the mobile ribbon', () => {
    useViewport(true);
    render(
      <HamburgerMenu
        ariaLabel="Navigation"
        items={[{ id: 'documents', label: 'Documents & agreements' }]}
        activeId="documents"
        onSelect={() => undefined}
      />,
    );

    expect(screen.getByRole('navigation')).toHaveClass('nav-list');
    expect(document.querySelector('[data-horizontal-overflow-viewport="true"]')).toBeInTheDocument();
    expect(screen.getByRole('navigation').parentElement).toHaveClass('ui-horizontal-overflow-scroller__content');
  });

  it.each([[false, 'smooth'], [true, 'instant']] as const)('scrolls an overflowing mobile navigation row with reduced motion %s', (reducedMotion, behavior) => {
    useViewport(true, reducedMotion);
    render(
      <HamburgerMenu
        ariaLabel="Navigation"
        items={[{ id: 'documents', label: 'Documents & agreements' }]}
        activeId="documents"
        onSelect={() => undefined}
      />,
    );

    const navigation = document.querySelector<HTMLElement>('[data-horizontal-overflow-viewport="true"]')!;
    Object.defineProperty(navigation, 'clientWidth', { configurable: true, value: 200 });
    Object.defineProperty(navigation, 'scrollWidth', { configurable: true, value: 500 });
    const scrollBy = vi.fn();
    navigation.scrollBy = scrollBy;
    fireEvent.scroll(navigation);

    expect(screen.queryByRole('button', { name: 'Scroll navigation left' })).not.toBeInTheDocument();
    const rightButton = screen.getByRole('button', { name: 'Scroll navigation right' });
    expect(rightButton).toHaveClass('ui-horizontal-overflow-scroller__button--end');
    fireEvent.click(rightButton);
    expect(scrollBy).toHaveBeenCalledWith({ left: 160, behavior });

    Object.defineProperty(navigation, 'scrollLeft', { configurable: true, value: 300 });
    fireEvent.scroll(navigation);
    expect(screen.getByRole('button', { name: 'Scroll navigation left' })).toHaveClass('ui-horizontal-overflow-scroller__button--start');
    expect(screen.queryByRole('button', { name: 'Scroll navigation right' })).not.toBeInTheDocument();
  });

  it('toggles compact mode from the hamburger button when uncontrolled', () => {
    render(
      <HamburgerMenu
        ariaLabel="Navigation"
        items={[{ id: 'documents', label: 'Documents' }]}
        onSelect={() => undefined}
      />,
    );

    const menu = screen.getByLabelText('Navigation');
    fireEvent.click(screen.getByRole('button', { name: 'Collapse navigation' }));

    expect(menu).toHaveClass('is-compact');
    expect(menu).toHaveStyle({ width: 'var(--ui-rail-compact-width)' });
    fireEvent.click(screen.getByRole('button', { name: 'Expand navigation' }));
    expect(menu).not.toHaveClass('is-compact');
  });

  it('can replace a custom footer with the same text and remove it', () => {
    const props = { ariaLabel: 'Navigation', items: [{ id: 'inbox', label: 'Inbox' }] };
    const view = render(<HamburgerMenu {...props} footer={<strong>Account</strong>} />);
    const custom = screen.getByText('Account');
    expect(custom.tagName).toBe('STRONG');
    view.rerender(<HamburgerMenu {...props} footer="Account" />);
    expect(custom).not.toBeInTheDocument();
    expect(screen.getByText('Account')).toBeInTheDocument();
    view.rerender(<HamburgerMenu {...props} />);
    expect(screen.queryByText('Account')).toBeNull();
  });

  it('shows item-label tooltips only while the rail is compact', async () => {
    const props = {
      ariaLabel: 'Navigation',
      items: [{ id: 'documents', label: 'Documents & agreements' }],
      activeId: 'documents',
      onSelect: () => undefined,
    };
    const view = render(<HamburgerMenu {...props} compact={false} />);
    let item = screen.getByRole('button', { name: 'Documents & agreements' });

    fireEvent.focus(item);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    view.rerender(<HamburgerMenu {...props} compact />);
    item = screen.getByRole('button', { name: 'Documents & agreements' });
    fireEvent.focus(item);
    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Documents & agreements'));

    view.rerender(<HamburgerMenu {...props} compact={false} />);
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('uses intrinsic width until its trailing border is dragged', () => {
    const onWidthChange = vi.fn();
    render(
      <HamburgerMenu
        ariaLabel="Navigation"
        items={[{ id: 'documents', label: 'Documents & agreements' }]}
        activeId="documents"
        onWidthChange={onWidthChange}
        onSelect={() => undefined}
      />,
    );

    const menu = screen.getByLabelText('Navigation');
    vi.spyOn(menu, 'getBoundingClientRect').mockReturnValue({ width: 240 } as DOMRect);
    const separator = screen.getByRole('separator', { name: 'Resize navigation' });

    expect(menu.parentElement).toHaveClass('ui-hamburger-menu-resize-host');
    expect(menu).not.toHaveClass('is-resized');
    fireEvent.pointerDown(separator, { clientX: 100, pointerId: 1 });
    fireEvent.pointerMove(window, { clientX: 132, pointerId: 1 });
    fireEvent.pointerUp(window, { pointerId: 1 });

    expect(menu).toHaveClass('is-resized');
    expect(menu).toHaveStyle({ width: '272px' });
    expect(onWidthChange).toHaveBeenLastCalledWith(272);

    fireEvent.doubleClick(separator);
    expect(menu).not.toHaveClass('is-resized');
    expect(onWidthChange).toHaveBeenLastCalledWith(undefined);
  });

  it('collapses when resized to its collapsed rail width', () => {
    const computedStyleSpy = vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      getPropertyValue: (property: string) => property === '--sidebar-collapsed-width' ? '64px' : '',
    } as CSSStyleDeclaration);
    const onWidthChange = vi.fn();
    render(
      <HamburgerMenu
        ariaLabel="Navigation"
        items={[{ id: 'documents', label: 'Documents & agreements' }]}
        resizable
        onWidthChange={onWidthChange}
        onSelect={() => undefined}
      />,
    );

    const menu = screen.getByLabelText('Navigation');
    vi.spyOn(menu, 'getBoundingClientRect').mockReturnValue({ width: 240 } as DOMRect);
    const separator = screen.getByRole('separator', { name: 'Resize navigation' });

    fireEvent.pointerDown(separator, { clientX: 240, pointerId: 1 });
    fireEvent.pointerMove(window, { clientX: 0, pointerId: 1 });

    computedStyleSpy.mockRestore();
    expect(menu).toHaveClass('is-compact');
    expect(onWidthChange).toHaveBeenLastCalledWith(undefined);

    fireEvent.click(screen.getByRole('button', { name: 'Expand navigation' }));
    expect(menu).not.toHaveClass('is-compact');
    expect(menu).not.toHaveClass('is-resized');
  });
});
