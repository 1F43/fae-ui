/** Verifies that tree selection preserves disabled leaves and time editing updates existing selections. */

import React, { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CheckTree } from '../react/controls/CheckTree';
import { CopyableLabel } from '../react/controls/CopyableLabel';
import { NumberInput } from '../react/controls/NumberInput';
import { ComboBox } from '../react/controls/ComboBox';
import { ColorPicker } from '../react/controls/ColorPicker';
import { TimePicker, DatePicker } from '../react/controls/TemporalPicker';
import { TabSelector } from '../react/controls/TabSelector';
import { ApplicationTabControl } from '../react/controls/ApplicationTabControl';
import { ToggleSwitch } from '../react/controls/ToggleSwitch';
import { TagInput } from '../react/controls/workspace';
import { PhoneInput, isValidPhone } from '../react/controls/ContactEditors';
import { ContextMenu } from '../react/overlays/ContextMenu';


afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe('Interaction and data correctness regressions', () => {
  it('parent selection preserves disabled leaves', () => {
    const change = vi.fn();
    render(<CheckTree nodes={[{ id: 'all', label: 'All', children: [
      { id: 'locked', label: 'Locked', disabled: true }, { id: 'free', label: 'Free' },
    ] }]} selectedLeafIds={new Set()} onSelectionChange={change} ariaLabel="Tree" initiallyExpandedIds={['all']} />);
    expect(screen.getByRole('checkbox', { name: 'Locked' })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'All' }));
    expect(change).toHaveBeenCalledWith(new Set(['free']));
  });

  it.each([[1234567890123, 1, 1234567890124], [0.3, 0.1, 0.4], [1e-200, 1e-200, 2e-200]])('steps %s by %s without discarding precision', (value, step, expected) => {
    const change = vi.fn();
    render(<NumberInput ariaLabel="Amount" value={value} step={step} onChange={change} />);
    fireEvent.click(screen.getByRole('button', { name: 'Increment Amount' }));
    expect(change).toHaveBeenCalledWith(expected);
  });

  it('multiple time mode edits an existing selected time', () => {
    const change = vi.fn();
    render(<TimePicker mode="multiple" value={['13:00']} onChange={change} />);
    fireEvent.click(screen.getByRole('button', { name: 'Choose time' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Time 1 minute' }), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(change).toHaveBeenCalledWith(['13:30']);
  });

  it('time mode keeps fractional-minute drafts from reaching the value', () => {
    const change = vi.fn();
    render(<TimePicker value="13:00" onChange={change} />);
    fireEvent.click(screen.getByRole('button', { name: 'Choose time' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Time minute' }), { target: { value: '30.5' } });
    expect(change).not.toHaveBeenCalled();
  });

  it.each(['combo', 'date', 'color'])('%s popup closes when the control becomes disabled', kind => {
    const change = vi.fn();
    const control = (disabled: boolean) => kind === 'combo'
      ? <ComboBox ariaLabel="Choice" options={[{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]} value="a" onChange={change} disabled={disabled} />
      : kind === 'date' ? <DatePicker value="2026-10-03" onChange={change} disabled={disabled} />
        : <ColorPicker value="#ff0000" onChange={change} disabled={disabled} />;
    const view = render(control(false));
    fireEvent.click(screen.getAllByRole('button')[0]);
    view.rerender(control(true));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(change).not.toHaveBeenCalled();
  });

  it.each([['123', false], ['+1 (555) 123-4567', true], ['1234567890123456', false]] as const)('the telephone pattern and helper agree for %s', (value, valid) => {
    render(<PhoneInput aria-label="Phone" value={value} onChange={vi.fn()} />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(() => new RegExp(input.pattern, 'v')).not.toThrow();
    expect(isValidPhone(input.value)).toBe(valid);
    expect(input.checkValidity()).toBe(valid);
  });

  it('submenu navigation keeps focus in the submenu', async () => {
    render(<ContextMenu x={0} y={0} onClose={vi.fn()} items={[
      { label: 'First' }, { label: 'More', submenu: [{ label: 'Child one' }, { label: 'Child two' }] },
    ]} />);
    const more = screen.getByRole('menuitem', { name: 'More' });
    act(() => more.focus());
    fireEvent.keyDown(more, { key: 'ArrowRight' });
    const child = await screen.findByRole('menuitem', { name: 'Child one' });
    await waitFor(() => expect(child).toHaveFocus());
    fireEvent.keyDown(child, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'Child two' })).toHaveFocus();
  });

  it.each(['selector', 'application'])('repeated arrows advance selection and focus in %s tabs', kind => {
    function Tabs() {
      const [value, setValue] = useState('a');
      return kind === 'selector'
        ? <TabSelector value={value} onChange={setValue} options={['a', 'b', 'c'].map(value => ({ value, label: value }))} />
        : <ApplicationTabControl activeTabId={value} onActivate={tab => setValue(tab.id)} tabs={['a', 'b', 'c'].map(id => ({ id, label: id }))} />;
    }
    render(<Tabs />);
    act(() => screen.getByRole('tab', { name: 'a' }).focus());
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'c' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'c' })).toHaveFocus();
  });

  it('a close button retains its native keyboard activation', () => {
    const close = vi.fn(), activate = vi.fn();
    render(<ApplicationTabControl activeTabId="b" onActivate={activate} onRequestClose={close}
      tabs={[{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }]} />);
    const button = screen.getByRole('button', { name: 'Close Alpha' });
    expect(fireEvent.keyDown(button, { key: 'Enter' })).toBe(true);
    fireEvent.click(button);
    expect(close).toHaveBeenCalledWith({ id: 'a', label: 'Alpha' });
    expect(activate).not.toHaveBeenCalled();
  });

  it('ToggleSwitch preserves its native accessible label', () => {
    render(<ToggleSwitch checked={false} onChange={vi.fn()} aria-label="Enable alerts" />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Enable alerts');
  });

});

describe('Editing and browser failure recovery', () => {
  it('splits pasted tags once, skips duplicates, and stops at the tag limit', () => {
    const onChange = vi.fn();
    render(<TagInput label="Tags" value={['Draft']} pasteDelimiter="," maxSelected={3} onChange={onChange} />);
    fireEvent.paste(screen.getByRole('textbox', { name: 'Tags' }), {
      clipboardData: { getData: () => ' Draft , Review, , Review, Approved, Published' },
    });
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['Draft', 'Review', 'Approved']);
  });


  it('adds and removes multiple times without replacing existing choices', () => {
    function Times() {
      const [value, setValue] = useState<string[]>(['13:00']);
      return <TimePicker mode="multiple" value={value} onChange={next => setValue(next as string[])} />;
    }
    render(<Times />);
    fireEvent.click(screen.getByRole('button', { name: 'Choose time' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Time minute' }), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add time' }));
    expect(screen.getByRole('spinbutton', { name: 'Time 2 minute' })).toHaveValue('30');
    fireEvent.click(screen.getAllByRole('button', { name: /^Remove / })[1]);
    expect(screen.queryByRole('spinbutton', { name: 'Time 2 minute' })).not.toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Time 1 minute' })).toHaveValue('0');
  });

  it.each([true, false])('reports unavailable or rejected clipboard writes (%s)', async unavailable => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const onCopyError = vi.fn();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: unavailable ? undefined
      : { writeText: vi.fn().mockRejectedValue(new Error('Not allowed')) } });
    try {
      render(<CopyableLabel value="value" onCopyError={onCopyError}>Value</CopyableLabel>);
      fireEvent.click(screen.getByRole('button', { name: 'Copy value' }));
      await waitFor(() => expect(onCopyError).toHaveBeenCalledOnce());
      expect(screen.getByRole('status')).toHaveTextContent('Could not copy value.');
    } finally {
      if (original) Object.defineProperty(navigator, 'clipboard', original);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('announces a successful clipboard write and reports the copied value', async () => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const writeText = vi.fn().mockResolvedValue(undefined);
    const onCopy = vi.fn();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    try {
      render(<CopyableLabel value="DOC-4821" onCopy={onCopy}>Document ID</CopyableLabel>);
      const button = screen.getByRole('button', { name: 'Copy value' });
      fireEvent.click(button);
      await waitFor(() => expect(onCopy).toHaveBeenCalledExactlyOnceWith('DOC-4821'));
      expect(writeText).toHaveBeenCalledWith('DOC-4821');
      expect(button).toHaveAttribute('data-copied');
      expect(screen.getByRole('status')).toHaveTextContent('Copied');
    } finally {
      if (original) Object.defineProperty(navigator, 'clipboard', original);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });
});
