/** Checks that component performance does not render closed ComboBox templates and reuses them during hover. */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ComboBox } from '../ComboBox';
import { CheckTree } from '../CheckTree';
import { ColorPicker } from '../ColorPicker';
import ScrollArea from '../../visual/ScrollArea';

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe('component performance and compatibility', () => {
  it('does not render closed ComboBox templates and reuses them during hover', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('ui-combobox-viewport') ? 320 : 32;
    });
    const renderOption = vi.fn(option => <strong>{option.label}</strong>);
    const options = Array.from({ length: 1000 }, (_, index) => ({ value: String(index), label: `Option ${index}` }));
    render(<ComboBox options={options} value="0" onChange={vi.fn()} renderOption={renderOption} ariaLabel="Choice" showTooltips={false} />);
    expect(renderOption).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Choice' }));
    const rendered = renderOption.mock.calls.length;
    expect(rendered).toBeGreaterThan(1);
    expect(rendered).toBeLessThan(30);
    fireEvent.pointerEnter(screen.getByText('Option 1').closest('button')!);
    expect(renderOption).toHaveBeenCalledTimes(rendered);
    expect(screen.getByText('Option 0', { selector: 'strong' }).closest('button')).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps tree parent selection, filtering and selection limits unchanged', () => {
    const onSelectionChange = vi.fn();
    const nodes = [{ id: 'parent', label: 'Parent', children: [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }] }];
    const view = render(<CheckTree nodes={nodes} selectedLeafIds={new Set(['a'])} ariaLabel="Tree" onSelectionChange={onSelectionChange} initiallyExpandedIds={['parent']} />);
    expect(screen.getByRole('checkbox', { name: 'Parent' })).toHaveAttribute('aria-checked', 'mixed');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Parent' }));
    expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(['a', 'b']));
    view.rerender(<CheckTree nodes={nodes} selectedLeafIds={new Set()} ariaLabel="Tree" onSelectionChange={onSelectionChange} visibleIds={new Set(['b'])} selectionScope="visible" maxSelected={1} />);
    expect(screen.queryByRole('checkbox', { name: 'Alpha' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Parent' }));
    expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(['b']));
    view.rerender(<CheckTree nodes={nodes} selectedLeafIds={new Set()} ariaLabel="Tree" onSelectionChange={onSelectionChange} maxSelected={1} />);
    expect(screen.getByRole('checkbox', { name: 'Parent' })).toBeDisabled();
  });

  it('does not retain timers when unmounted during scrollbar dragging', () => {
    vi.useFakeTimers();
    const view = render(<ScrollArea viewportClassName="test-scroll"><div>Content</div></ScrollArea>);
    const viewport = view.container.querySelector<HTMLElement>('.test-scroll')!;
    Object.defineProperties(viewport, { clientHeight: { value: 100 }, scrollHeight: { value: 500 } });
    fireEvent.scroll(viewport);
    fireEvent.pointerDown(view.container.querySelector('[data-scroll-thumb]')!, { clientY: 10 });
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('caches saturation geometry while retaining continuous color callbacks', () => {
    const onChange = vi.fn();
    render(<ColorPicker value="#ff0000" onChange={onChange} />);
    fireEvent.click(screen.getAllByRole('button')[0]);
    const slider = screen.getByRole('slider', { name: 'Color saturation and brightness' });
    const measure = vi.spyOn(slider, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 100));
    slider.setPointerCapture = vi.fn(); slider.hasPointerCapture = () => true; slider.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(slider, { pointerId: 1, clientX: 50, clientY: 50 });
    fireEvent.pointerMove(slider, { pointerId: 1, clientX: 60, clientY: 60 });
    fireEvent.pointerMove(slider, { pointerId: 1, clientX: 70, clientY: 70 });
    expect(measure).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(3);
    fireEvent.scroll(window);
    fireEvent.pointerMove(slider, { pointerId: 1, clientX: 80, clientY: 80 });
    expect(measure).toHaveBeenCalledTimes(2);
    fireEvent.pointerUp(slider, { pointerId: 1 });
    expect(slider.releasePointerCapture).toHaveBeenCalledWith(1);
  });
});
