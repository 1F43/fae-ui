/** Checks menu placement and viewport clamping for the React context menu. */

import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ContextMenu } from '../ContextMenu';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it.each([
  { name: 'beside the hovered row', x: 80, y: 40, left: 305, top: 380 },
  { name: 'to the left at the right edge', x: 800, y: 40, left: 615, top: 380 },
  { name: 'within the bottom edge', x: 80, y: 600, left: 305, top: 668 },
])('opens a reachable submenu $name', ({ x, y, left, top }) => {
  vi.useFakeTimers();
  vi.stubGlobal('innerWidth', 1024);
  vi.stubGlobal('innerHeight', 768);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    if (this.getAttribute('role') === 'menu') {
      const nested = this.dataset.contextMenuDepth === '1';
      return new DOMRect(parseFloat(this.style.left) || 0, parseFloat(this.style.top) || 0,
        nested ? 180 : 220, nested ? 100 : 400);
    }
    if (this.matches('[aria-haspopup="menu"]')) {
      const menu = this.closest<HTMLElement>('[role="menu"]')!;
      return new DOMRect(parseFloat(menu.style.left) + 4, parseFloat(menu.style.top) + 340, 212, 24);
    }
    return new DOMRect();
  });
  const action = vi.fn();
  const onClose = vi.fn();
  render(<ContextMenu x={x} y={y} onClose={onClose} items={[
    { label: 'First', action: vi.fn() },
    { label: 'More', submenu: [{ label: 'Nested action', action }] },
  ]} />);

  const trigger = screen.getByRole('menuitem', { name: 'More' });
  fireEvent.mouseEnter(trigger);
  const child = screen.getByRole('menuitem', { name: 'Nested action' });
  const submenu = child.closest('[role="menu"]')!;
  expect(submenu).toHaveStyle({ left: `${left}px`, top: `${top}px` });

  fireEvent.mouseLeave(trigger);
  act(() => vi.advanceTimersByTime(75));
  fireEvent.mouseEnter(submenu);
  act(() => vi.advanceTimersByTime(200));
  expect(child).toBeInTheDocument();
  fireEvent.click(child);
  expect(action).toHaveBeenCalledOnce();
  expect(onClose).toHaveBeenCalledOnce();
});
