/** Checks that file picker shows the filename in a themed tooltip without native title attributes. */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FilePicker } from '../FilePicker';

describe('FilePicker', () => {
  it('shows the filename in a themed tooltip without native title attributes', async () => {
    const { container } = render(<FilePicker ariaLabel="Firm icon" fileName="brand.png" onSelect={vi.fn()}/>);
    fireEvent.focus(screen.getByRole('button', { name: 'Firm icon: brand.png' }));

    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('brand.png'));
    expect(screen.getByRole('tooltip')).toHaveClass('app-tooltip-content');
    expect(container.querySelector('[title]')).toBeNull();
  });

  it('opens the native picker and reports the same file on repeated selections', () => {
    const onSelect = vi.fn();
    const { container } = render(<FilePicker ariaLabel="Firm icon" onSelect={onSelect}/>);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const open = vi.spyOn(input, 'click');
    fireEvent.click(screen.getByRole('button', { name: 'Firm icon: No file selected' }));
    expect(open).toHaveBeenCalledOnce();

    const file = new File(['image'], 'brand.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenLastCalledWith(file);
  });

  it('shows the chosen filename and prevents opening while disabled', () => {
    const { container } = render(<FilePicker ariaLabel="Firm icon" fileName="brand.png" disabled onSelect={vi.fn()}/>);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const open = vi.spyOn(input, 'click');
    const button = screen.getByRole('button', { name: 'Firm icon: brand.png' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(open).not.toHaveBeenCalled();
  });
});
