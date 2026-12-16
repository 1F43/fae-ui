/** Checks that collection controls submits grouped checkboxes and clears their required error when any option is chosen. */

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AccordionGroup, Autocomplete, CheckboxGroup, Form, Tabs } from '../index';
import { createMenu, createTokenField } from '../../../dom';

describe('shared collection controls', () => {
  it('submits grouped checkboxes and clears their required error when any option is chosen', () => {
    const submit = vi.fn();
    render(<Form onSubmit={submit}><CheckboxGroup label="Updates" name="updates" required
      items={[{ value: 'account', label: 'Account' }, { value: 'product', label: 'Product' }]} />
      <button>Save</button></Form>);
    const form = screen.getByRole('button', { name: 'Save' }).closest('form')!;
    expect(form.checkValidity()).toBe(false);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Product' }));
    expect(form.checkValidity()).toBe(true);
    fireEvent.submit(form);
    expect(submit.mock.calls[0][0].getAll('updates')).toEqual(['product']);
  });

  it('selects filtered autocomplete options by keyboard while keeping input focus', () => {
    const select = vi.fn();
    render(<Autocomplete label="Search cities" items={[
      { value: '1', label: 'Berlin', disabled: true },
      { value: '2', label: 'Bern' },
    ]} onSelect={select} />);
    const input = screen.getByRole('combobox');
    input.focus();
    fireEvent.input(input, { target: { value: 'ber' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { name: 'Bern' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(select).toHaveBeenCalledWith(expect.objectContaining({ value: '2' }));
    expect(input).toHaveFocus();
    expect(input).toHaveValue('Bern');
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps accordion content by id and skips disabled headers when wrapping focus', () => {
    const items = [
      { id: 'first', summary: <strong>First</strong>, content: <input aria-label="Notes" /> },
      { id: 'locked', summary: 'Locked', disabled: true },
      { id: 'last', summary: 'Last' },
    ];
    const { rerender } = render(<AccordionGroup items={items} defaultExpandedIds={['first']} />);
    const first = screen.getByRole('button', { name: 'First' });
    const last = screen.getByRole('button', { name: 'Last' });
    const notes = screen.getByLabelText('Notes');
    fireEvent.input(notes, { target: { value: 'Keep this' } });
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(last).toHaveFocus();
    fireEvent.keyDown(last, { key: 'ArrowDown' });
    expect(first).toHaveFocus();
    rerender(<AccordionGroup items={[items[2], { ...items[0], summary: 'First' }]} />);
    expect(screen.getByLabelText('Notes')).toBe(notes);
    expect(notes).toHaveValue('Keep this');
    expect(first).toHaveTextContent('First');
    expect(first.querySelector('strong')).toBeNull();
  });

  it('keeps the accepted tab when control is released after a rejected change', () => {
    const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
    const change = vi.fn();
    const props = { options, ariaLabel: 'Pages', defaultValue: 'a', onChange: change };
    const { rerender } = render(<Tabs {...props} value="b" />);
    const first = screen.getByRole('tab', { name: 'A' });
    fireEvent.click(first);
    expect(change).toHaveBeenCalledWith('a');
    rerender(<Tabs {...props} />);
    expect(screen.getByRole('tab', { name: 'B' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(first);
    expect(first).toHaveAttribute('aria-selected', 'true');
  });

  it('leaves manual tabs unchanged on focus and preserves inactive panel state', () => {
    render(<Tabs ariaLabel="Settings" keyboardActivation="manual" options={[
      { value: 'a', label: 'General', panel: <input aria-label="Display name" defaultValue="Original" /> },
      { value: 'b', label: 'Appearance', panel: 'Appearance panel' },
    ]} />);
    const general = screen.getByRole('tab', { name: 'General' });
    const appearance = screen.getByRole('tab', { name: 'Appearance' });
    const input = screen.getByRole('textbox', { name: 'Display name' });
    fireEvent.input(input, { target: { value: 'Edited' } });
    general.focus();
    fireEvent.keyDown(general, { key: 'ArrowRight' });
    expect(appearance).toHaveFocus();
    expect(general).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(appearance);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Appearance panel');
    fireEvent.click(general);
    expect(screen.getByRole('textbox', { name: 'Display name' })).toBe(input);
    expect(input).toHaveValue('Edited');
  });

  it('waits for the owner before closing a controlled menu', () => {
    const root = document.body.appendChild(document.createElement('div'));
    const settings = { label: 'Options', items: [{ label: 'Show' }], onOpenChange: vi.fn() };
    const menu = createMenu(root, { ...settings, open: true });
    try {
      fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
      expect(settings.onOpenChange).toHaveBeenCalledWith(false);
      expect(screen.getByRole('menu')).toBeInTheDocument();
      menu.update({ ...settings, open: false });
      expect(screen.queryByRole('menu')).toBeNull();
    } finally {
      menu.dispose();
      root.remove();
    }
  });

  it('keeps a multi-select action menu open and restores its trigger on escape', () => {
    const root = document.body.appendChild(document.createElement('div'));
    const changed = vi.fn();
    const menu = createMenu(root, { label: 'Columns', selectionMode: 'multiple', onSelectionChange: changed,
      items: [{ id: 'volume', label: 'Volume' }] });
    const trigger = screen.getByRole('button', { name: 'Columns' });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Volume' }));
    expect(screen.getByRole('menuitemcheckbox', { name: 'Volume' })).toHaveAttribute('aria-checked', 'true');
    expect(changed).toHaveBeenCalledWith(['volume']);
    fireEvent.keyDown(screen.getByRole('menuitemcheckbox'), { key: 'Escape' });
    expect(trigger).toHaveFocus();
    menu.dispose();
    root.remove();
  });

  it('keeps the accepted token field text when releasing control', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const field = createTokenField(host, { label: 'Note', value: [{ type: 'text', text: 'Saved' }] });
    try {
      const editor = screen.getByRole('textbox', { name: 'Note' });
      editor.textContent = 'Draft';
      fireEvent.input(editor);
      field.update({ label: 'Note' });
      expect(editor).toHaveTextContent('Saved');
    } finally {
      field.dispose();
      host.remove();
    }
  });

  it('discards stale token suggestions when the provider changes or editing stops', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const settings = (label: string) => ({
      label: 'Message',
      getSuggestions: () => ({ query: '@', items: [{ id: label, label }] }),
    });
    const field = createTokenField(host, settings('First'));
    const editor = screen.getByRole('combobox', { name: 'Message' });
    editor.textContent = '@';
    document.getSelection()!.collapse(editor.firstChild!, 1);
    fireEvent.input(editor);
    expect(screen.getByRole('option')).toHaveTextContent('First');
    field.update(settings('Second'));
    expect(screen.getByRole('option')).toHaveTextContent('Second');
    field.update({ ...settings('Second'), readOnly: true });
    expect(screen.queryByRole('option')).toBeNull();
    expect(editor).not.toHaveAttribute('aria-controls');
    field.dispose();
    host.remove();
  });

  it('creates inline tokens without losing surrounding plain text or the form value', () => {
    const host = document.body.appendChild(document.createElement('form'));
    const change = vi.fn();
    const field = createTokenField(host, {
      label: 'Message', name: 'message', onChange: change,
      tokenize: text => text.split(/(@alex)(?= )/).filter(Boolean)
        .map(part => ({ type: part === '@alex' ? 'token' : 'text', text: part })),
    });
    const editor = screen.getByRole('textbox', { name: 'Message' });
    editor.textContent = 'For @alex today';
    fireEvent.input(editor);
    expect(editor.querySelector('.ui-tag-chip')).toHaveTextContent('@alex');
    expect(change.mock.calls[0][0].map((part: { type: string }) => part.type)).toEqual(['text', 'token', 'text']);
    expect(new FormData(host).get('message')).toBe('For @alex today');
    field.dispose();
    host.remove();
  });
});
