/** Checks that combo box marks the selected option inside the spaced options container. */

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ComboBox } from '../ComboBox';

describe('ComboBox', () => {
  it('marks the selected option inside the spaced options container', () => {
    render(
      <ComboBox
        ariaLabel="Report type"
        options={[
          { value: 'summary', label: 'Summary' },
          { value: 'details', label: 'Details' },
        ]}
        value="details"
        onChange={vi.fn()}
        showTooltips={false}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Report type' }));

    const selectedOption = screen.getByRole('option', { name: 'Details' });
    expect(selectedOption).toHaveClass('symbol-item', 'selected');
    expect(selectedOption.parentElement).toHaveClass('app-combobox-options');
  });

  it('does not make the dropdown narrower than its trigger', () => {
    render(
      <ComboBox
        ariaLabel="Report type"
        options={[{ value: 'summary', label: 'Client account summary' }]}
        value="summary"
        onChange={vi.fn()}
        showTooltips={false}
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Report type' });
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
      width: 476,
      height: 36,
      top: 16,
      right: 500,
      bottom: 52,
      left: 24,
      x: 24,
      y: 16,
      toJSON: () => ({}),
    });

    fireEvent.click(trigger);

    const dropdown = document.body.querySelector('.symbol-selector-dropdown') as HTMLDivElement;
    expect(dropdown).toBeInTheDocument();
    expect(dropdown.style.width).toBe('476px');
  });
});
