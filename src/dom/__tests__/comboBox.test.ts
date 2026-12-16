/** Checks that combo box filters grouped options, selects by keyboard and restores focus inside the owner document. */

import { describe, expect, it, vi } from 'vitest';
import { createComboBox } from '../index';

describe('plain TypeScript ComboBox', () => {
  it('filters grouped options, selects by keyboard and restores focus inside the owner document', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const onChange = vi.fn();
    const options = { value: 'a', onChange, showSearch: true, ariaLabel: 'Choice', options: [
      { value: 'a', group: 'Letters', label: 'Alpha' }, { value: 'b', group: 'Letters', label: 'Beta' },
    ] };
    const control = createComboBox(host, options);
    const trigger = host.querySelector('button')!;
    try {
      trigger.click();
      const viewport = document.querySelector('.ui-combobox-viewport')!;
      expect(viewport.classList.contains('ui-scroll-viewport')).toBe(true);
      expect(viewport.parentElement?.querySelector('[data-axis=y]')).toBeTruthy();
      const search = document.querySelector<HTMLInputElement>('[type=search]')!;
      for (const key of ['Home', 'End']) {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        search.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
        expect(search).toHaveFocus();
      }
      search.value = 'bet';
      search.dispatchEvent(new Event('input'));
      expect(document.querySelectorAll('[role=option]')).toHaveLength(1);
      search.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown' }));
      const item = document.activeElement as HTMLButtonElement;
      expect(item.textContent).toBe('Beta');
      item.click();
      expect(onChange).toHaveBeenCalledWith('b');
      expect(document.activeElement).toBe(trigger);
      control.update({ ...options, value: 'b' });
      expect(trigger.textContent).toBe('Beta');
      trigger.click();
      control.update({ ...options, disabled: true });
      expect(document.querySelector('[role=listbox]')).toBeNull();
    } finally { control.dispose(); host.remove(); }
  });

  it('keeps focused rows and updates only the changed selection templates', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const options = ['A', 'B', 'C'].map(value => ({ value, label: value }));
    const renderOption = vi.fn((item, selected) => selected ? item.label + ' selected' : item.label);
    const settings = { options, value: 'A', renderOption, onChange: vi.fn(), closeOnSelect: false };
    const control = createComboBox(host, settings);
    try {
      host.querySelector('button')!.click();
      const rows = document.querySelectorAll('[role=option]');
      renderOption.mockClear();
      control.update({ ...settings, value: 'B' });
      expect(rows[0]).toHaveFocus();
      expect(rows[0]).toHaveTextContent(/^A$/);
      expect(rows[1]).toHaveTextContent('B selected');
      expect(renderOption).toHaveBeenCalledTimes(2);
      rows[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      expect(rows[2]).toHaveFocus();
    } finally { control.dispose(); host.remove(); }
  });

  it('retains an off-page selection and lets the server choose the matches', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const selectedOption = { value: 'A', label: 'Alpha' };
    const settings = {
      options: [{ value: 'B', label: 'Beta' }], selectedOption, value: 'A', filter: false as const,
      query: 'remote', onQueryChange: vi.fn(), onChange: vi.fn(),
    };
    const control = createComboBox(host, settings);
    try {
      const trigger = host.querySelector('button')!;
      expect(trigger).toHaveTextContent('Alpha');
      trigger.click();
      expect(document.querySelector('[role=option]')).toHaveTextContent('Beta');
      control.update({ ...settings, value: 'C', placeholder: 'Pick one' });
      expect(trigger).toHaveTextContent('Pick one');
    } finally { control.dispose(); host.remove(); }
  });
});
