/** Checks that split button draws the same check in the split toggle and the menu, and keeps the mark mounted. */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SplitButton, SplitToggle } from '../workspace';

it('draws the same check in the split toggle and the menu, and keeps the mark mounted', () => {
  const options = { label: 'Line', menuLabel: 'Tools', items: [{ label: 'Line', checked: true }] };
  const { rerender } = render(<SplitToggle {...options} active />);
  const primary = screen.getByRole('button', { name: 'Line' });
  const mark = primary.querySelector('.ui-check-mark');
  expect(mark).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Tools' }));
  expect(screen.getByRole('menuitemcheckbox').querySelector('.ui-check-mark')).toEqual(mark);
  rerender(<SplitToggle {...options} active={false} />);
  expect(primary).toHaveAttribute('aria-pressed', 'false');
  expect(primary.querySelector('.ui-check-mark')).toBe(mark);
});

it('keeps a selected drawing icon in both the primary button and the menu', () => {
  const icon = <svg data-testid="tool" />;
  render(<SplitToggle label="Line" menuLabel="Tools" active icon={icon}
    items={[{ label: 'Line', checked: true, selectionRole: 'radio', icon }]} />);
  fireEvent.click(screen.getByRole('button', { name: 'Tools' }));
  expect(screen.getAllByTestId('tool')).toHaveLength(2);
  expect(screen.getByRole('menuitemradio')).toHaveAttribute('aria-checked', 'true');
  expect(document.querySelector('.ui-check-mark')).toBeNull();
});

it('opens commands from either target unless the primary has its own action', () => {
  const action = vi.fn();
  const options = { label: 'Clear', menuLabel: 'Clear options', items: [{ label: 'Clear all', action }] };
  const { rerender } = render(<SplitButton {...options} />);
  const primary = screen.getByRole('button', { name: 'Clear' });
  const arrow = screen.getByRole('button', { name: 'Clear options' });
  expect(primary).not.toHaveAttribute('aria-pressed');
  fireEvent.click(primary);
  expect(arrow).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(screen.getByRole('menuitem'));
  expect(action).toHaveBeenCalledOnce();
  expect(primary).toHaveAttribute('aria-expanded', 'false');
  const onActivate = vi.fn();
  rerender(<SplitButton {...options} onActivate={onActivate} />);
  fireEvent.click(primary);
  expect(onActivate).toHaveBeenCalledOnce();
  expect(primary).not.toHaveAttribute('aria-haspopup');
  fireEvent.click(arrow);
  expect(arrow).toHaveAttribute('aria-expanded', 'true');
});

it('expands the compact arrow without activating the drawing tool', () => {
  const onActivate = vi.fn();
  render(<SplitToggle compact active={false} icon={<svg />} label="Curve"
    menuLabel="Choose tool" items={[{ label: 'Curve', active: true }]} onActivate={onActivate} />);
  const arrow = screen.getByRole('button', { name: 'Choose tool' });
  fireEvent.click(arrow);
  expect(arrow).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Curve' })).toHaveAttribute('aria-pressed', 'false');
  expect(onActivate).not.toHaveBeenCalled();
  fireEvent.keyDown(screen.getByRole('menuitem'), { key: 'Escape' });
  expect(arrow).toHaveAttribute('aria-expanded', 'false');
});

it('opens a compact flyout at the current tool and preserves it during keyboard navigation', () => {
  const items = [{ header: true, label: 'Tools' }, { label: 'Line' }, { label: 'Curve', active: true }];
  render(<SplitToggle compact active icon={<svg />} label="Curve" menuLabel="Choose tool" items={items} />);
  const arrow = screen.getByRole('button', { name: 'Choose tool' });
  expect(arrow.parentElement).toHaveClass('ui-compact-flyout');
  arrow.focus();
  fireEvent.click(arrow);
  const selected = screen.getByRole('menuitem', { name: 'Curve' });
  expect(selected).toHaveFocus();
  expect(selected).toHaveAttribute('aria-current', 'true');
  fireEvent.keyDown(selected, { key: 'ArrowUp' });
  const line = screen.getByRole('menuitem', { name: 'Line' });
  expect(line).toHaveFocus();
  expect(line).not.toHaveAttribute('aria-current');
  fireEvent.keyDown(line, { key: 'Escape' });
  expect(arrow).toHaveFocus();
  expect(arrow).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('menu')).toBeNull();
});

it('leaves command rows idle when opening with the pointer and supports keyboard navigation', () => {
  render(<SplitButton label="Run" menuLabel="Actions" items={[{ label: 'First' }, { label: 'Second' }]} />);
  const arrow = screen.getByRole('button', { name: 'Actions' });
  fireEvent.click(arrow, { detail: 1 });
  const menu = screen.getByRole('menu');
  expect(menu).toHaveFocus();
  expect(menu.querySelector('[aria-checked], [aria-current]')).toBeNull();
  fireEvent.keyDown(menu, { key: 'ArrowDown' });
  expect(screen.getByRole('menuitem', { name: 'First' })).toHaveFocus();
});

it('keeps the current tool selected without moving pointer focus to its row', () => {
  render(<SplitToggle compact active icon={<svg />} label="Curve" menuLabel="Tools"
    items={[{ label: 'Line' }, { label: 'Curve', active: true }]} />);
  fireEvent.click(screen.getByRole('button', { name: 'Tools' }), { detail: 1 });
  const menu = screen.getByRole('menu');
  expect(menu).toHaveFocus();
  expect(screen.getByRole('menuitem', { name: 'Curve' })).toHaveAttribute('aria-current', 'true');
  fireEvent.keyDown(menu, { key: 'ArrowDown' });
  expect(screen.getByRole('menuitem', { name: 'Line' })).toHaveFocus();
});
