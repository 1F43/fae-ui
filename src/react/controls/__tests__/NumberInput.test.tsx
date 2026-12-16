/** Checks that number input is a custom spinbutton without a browser number input. */

import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { NumberInput } from '../NumberInput';

function ControlledNumberInput({ initial = 2, min, max, step = 1 }: {
  initial?: number;
  min?: number;
  max?: number;
  step?: number;
}) {
  const [value, setValue] = useState(initial);
  return <NumberInput ariaLabel="Quantity" value={value} min={min} max={max} step={step} onChange={setValue} />;
}

describe('NumberInput', () => {
  it('is a custom spinbutton without a browser number input', () => {
    render(<ControlledNumberInput />);

    const input = screen.getByRole('spinbutton', { name: 'Quantity' });
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveAttribute('inputmode', 'decimal');
    expect(input).toHaveAttribute('aria-valuenow', '2');
  });

  it('steps with its buttons and keyboard', () => {
    render(<ControlledNumberInput step={0.25} />);

    const input = screen.getByRole('spinbutton', { name: 'Quantity' });
    fireEvent.click(screen.getByRole('button', { name: 'Increment Quantity' }));
    expect(input).toHaveValue('2.25');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveValue('2');
  });

  it('respects minimum and maximum bounds', () => {
    const onChange = vi.fn();
    render(<NumberInput ariaLabel="Quantity" value={3} min={1} max={3} onChange={onChange} />);

    expect(screen.getByRole('button', { name: 'Increment Quantity' })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole('spinbutton', { name: 'Quantity' }), { key: 'ArrowUp' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('steps by wheel in the configured mode and releases scrolling at a bound', () => {
    const change = vi.fn();
    const props = { ariaLabel: 'Quantity', value: 2, min: 1, max: 3, onChange: change };
    const { rerender } = render(<NumberInput {...props} wheelStep="focus" />);
    const input = screen.getByRole('spinbutton');
    expect(fireEvent.wheel(input, { deltaY: -100, cancelable: true })).toBe(true);
    expect(change).not.toHaveBeenCalled();
    input.focus();
    expect(fireEvent.wheel(input, { deltaY: -100, cancelable: true })).toBe(false);
    expect(change).toHaveBeenLastCalledWith(3);
    input.blur();
    rerender(<NumberInput {...props} wheelStep="hover" />);
    expect(fireEvent.wheel(input, { deltaY: 100, cancelable: true })).toBe(false);
    expect(change).toHaveBeenLastCalledWith(1);
    rerender(<NumberInput {...props} value={1} wheelStep="hover" />);
    expect(fireEvent.wheel(input, { deltaY: 100, cancelable: true })).toBe(true);
    expect(change).toHaveBeenCalledTimes(2);
  });

  it('steps on hover by default and allows wheel stepping to be disabled', () => {
    const change = vi.fn();
    const props = { ariaLabel: 'Quantity', value: 2, min: 1, max: 3, onChange: change };
    const { rerender } = render(<NumberInput {...props} />);
    const input = screen.getByRole('spinbutton');
    const wheelUp = { deltaY: -100, cancelable: true };
    expect(document.activeElement).not.toBe(input);
    expect(fireEvent.wheel(input, { ...wheelUp, ctrlKey: true })).toBe(true);
    expect(change).not.toHaveBeenCalled();
    expect(fireEvent.wheel(input, wheelUp)).toBe(false);
    expect(change).toHaveBeenLastCalledWith(3);
    rerender(<NumberInput {...props} wheelStep={false} />);
    expect(fireEvent.wheel(input, wheelUp)).toBe(true);
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('preserves numeric draft text without emitting a competing numeric change', () => {
    const onChange = vi.fn();
    const onTextChange = vi.fn();
    render(<NumberInput ariaLabel="Quantity" value="1" onChange={onChange} onTextChange={onTextChange} />);

    const input = screen.getByRole('spinbutton', { name: 'Quantity' });
    fireEvent.change(input, { target: { value: '1.' } });
    expect(onTextChange).toHaveBeenCalledWith('1.');
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: 'not a number' } });
    expect(onTextChange).toHaveBeenCalledTimes(1);
  });

  it('keeps intermediate fractional and negative drafts in numeric mode', () => {
    render(<ControlledNumberInput />);

    const input = screen.getByRole('spinbutton', { name: 'Quantity' });
    fireEvent.change(input, { target: { value: '0.' } });
    expect(input).toHaveValue('0.');
    fireEvent.change(input, { target: { value: '0.5' } });
    expect(input).toHaveAttribute('aria-valuenow', '0.5');

    fireEvent.change(input, { target: { value: '' } });
    fireEvent.change(input, { target: { value: '-' } });
    expect(input).toHaveValue('-');
    fireEvent.change(input, { target: { value: '-3' } });
    expect(input).toHaveAttribute('aria-valuenow', '-3');

    fireEvent.change(input, { target: { value: '-' } });
    fireEvent.blur(input);
    expect(input).toHaveValue('-3');
  });

  it('replaces the draft when the controlled value changes elsewhere', () => {
    const { rerender } = render(<NumberInput ariaLabel="Quantity" value={1} onChange={() => undefined} />);
    const input = screen.getByRole('spinbutton', { name: 'Quantity' });
    fireEvent.change(input, { target: { value: '1.' } });
    expect(input).toHaveValue('1.');

    rerender(<NumberInput ariaLabel="Quantity" value={7} onChange={() => undefined} />);
    expect(input).toHaveValue('7');
  });
});
