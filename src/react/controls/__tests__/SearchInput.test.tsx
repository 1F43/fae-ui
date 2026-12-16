/** Checks that search input enables the inactive search icon by default. */

import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { SearchInput } from '../SearchInput';

describe('SearchInput', () => {
  it('enables the inactive search icon by default', () => {
    render(<SearchInput aria-label="Search" placeholder="Search" autoFocus />);

    const input = screen.getByRole('textbox');
    expect(input).toHaveFocus();
    expect(document.querySelector('.app-search-input-icon[data-visible]')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'query' } });
    expect(document.querySelector('.app-search-input-icon[data-visible]')).not.toBeInTheDocument();
  });

  it('can disable the inactive search icon', () => {
    render(<SearchInput aria-label="Search" placeholder="Search" showSearchIcon={false} />);

    expect(document.querySelector('.app-search-input-icon')).not.toBeInTheDocument();
  });

  it('clears a controlled query and returns focus to the input', () => {
    function ControlledSearch() {
      const [value, setValue] = useState('query');
      return <SearchInput value={value} onChange={event => setValue(event.target.value)} clearable clearLabel="Clear query" />;
    }
    render(<ControlledSearch />);

    const input = screen.getByRole('textbox');
    fireEvent.click(screen.getByRole('button', { name: 'Clear query' }));

    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Clear query' })).not.toBeInTheDocument();
    expect(document.querySelector('.app-search-input-icon[data-visible]')).toBeInTheDocument();
  });

  it('owns the optional clear button inside the field surface', () => {
    const { rerender } = render(<SearchInput type="search" defaultValue="query" clearable />);
    const input = screen.getByRole('searchbox');
    const clear = screen.getByRole('button', { name: 'Clear search' });
    expect(clear.parentElement).toBe(input.parentElement);
    expect(clear.parentElement).toHaveClass('app-search-input-surface');

    rerender(<SearchInput type="search" defaultValue="query" clearable={false} />);
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
    expect(input).toHaveValue('query');
  });

  it('reserves icon space even when the caller supplies input padding', () => {
    render(<SearchInput placeholder="Search indicators..." style={{ padding: '4px 7px', paddingLeft: 7 }} />);

    const input = screen.getByRole('textbox');
    expect(input.style.paddingLeft).toBe('var(--search-input-icon-padding)');
    expect(input).toHaveStyle({ paddingRight: '7px' });

    fireEvent.change(input, { target: { value: 'query' } });
    expect(input).toHaveStyle({ paddingLeft: '7px' });

    fireEvent.change(input, { target: { value: '' } });
    expect(input.style.paddingLeft).toBe('var(--search-input-icon-padding)');
  });
});
