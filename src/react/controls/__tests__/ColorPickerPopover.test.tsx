/** Checks that color picker popover opens without a trigger, stays in the viewport, and dismisses from keyboard or backdrop. */

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ColorPickerPopover } from '../ColorPickerPopover';

describe('ColorPickerPopover', () => {
  it('opens without a trigger, stays in the viewport, and dismisses from keyboard or backdrop', () => {
    const onClose = vi.fn();
    render(<ColorPickerPopover value="#4888e9" onChange={vi.fn()} anchor={{ x: window.innerWidth - 2, y: window.innerHeight - 2 }} onClose={onClose} />);
    const popup = screen.getByRole('dialog', { name: 'Choose color' });
    expect(screen.queryByRole('button', { name: 'Choose color' })).not.toBeInTheDocument();
    expect(Number.parseFloat(popup.style.left) + Number.parseFloat(popup.style.width)).toBeLessThanOrEqual(window.innerWidth);
    expect(Number.parseFloat(popup.style.top)).toBeLessThan(window.innerHeight - 314);
    expect(screen.getByRole('slider', { name: 'Color saturation and brightness' })).toHaveFocus();
    fireEvent.keyDown(popup, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledWith(true);
    fireEvent.pointerDown(document.querySelector('.app-color-picker-backdrop')!);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('separates draft edits from Apply and rejects invalid or disabled commits', () => {
    const onChange = vi.fn(), onApply = vi.fn();
    const props = { value: '#4888e9', anchor: { x: 10, y: 10 }, onClose: vi.fn(), onChange, onApply };
    const view = render(<ColorPickerPopover {...props} />);
    const hex = screen.getByRole('textbox', { name: 'Hex color' });
    fireEvent.click(screen.getByRole('button', { name: 'Use #f23645' }));
    expect(onChange).toHaveBeenCalledWith('#f23645');
    expect(onApply).not.toHaveBeenCalled();
    fireEvent.change(hex, { target: { value: '#abc' } });
    fireEvent.keyDown(hex, { key: 'Enter' });
    expect(onApply).toHaveBeenCalledExactlyOnceWith('#aabbcc');
    fireEvent.change(hex, { target: { value: 'invalid' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onApply).toHaveBeenCalledOnce();
    view.rerender(<ColorPickerPopover {...props} disabled />);
    expect(hex).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
    fireEvent.keyDown(hex, { key: 'Enter' });
    expect(onApply).toHaveBeenCalledOnce();
  });
});
