/** Checks that application tab control fills the available width when rendered as a standalone strip. */

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApplicationTabControl } from '../ApplicationTabControl';

const tabs = [
  { id: 'monitoring', label: 'Monitoring' },
  { id: 'trading', label: 'Trading' },
];

describe('ApplicationTabControl', () => {
  it('fills the available width when rendered as a standalone strip', () => {
    const { container } = render(
      <ApplicationTabControl
        tabs={tabs}
        activeTabId="monitoring"
        onActivate={() => undefined}
      />,
    );

    const control = container.querySelector('.application-tab-control--strip-only');
    expect(getComputedStyle(control as Element).display).toBe('flex');
    expect(container.querySelector('.application-tab-control__overflow')).toHaveStyle({
      flex: '1 1 0%',
      height: 'auto',
      minHeight: '0',
      maxHeight: 'none',
      alignSelf: 'stretch',
    });
  });

  it('blocks duplicate close requests and allows retry after a failure', async () => {
    const error = new Error('Save failed');
    const onRequestClose = vi.fn().mockRejectedValueOnce(error);
    const onCloseError = vi.fn();
    render(<ApplicationTabControl tabs={tabs} activeTabId="monitoring" onActivate={vi.fn()}
      onRequestClose={onRequestClose} onCloseError={onCloseError} />);
    const close = screen.getByRole('button', { name: 'Close Monitoring' });
    const tab = screen.getByRole('tab', { name: 'Monitoring' });
    fireEvent.click(close);
    fireEvent.keyDown(tab, { key: 'Delete' });
    expect(onRequestClose).toHaveBeenCalledTimes(1);
    expect(tab).toHaveAttribute('aria-busy', 'true');
    await Promise.resolve();
    expect(onCloseError).toHaveBeenCalledWith(tabs[0], error);
    expect(close).toBeEnabled();
    fireEvent.click(close);
    expect(onRequestClose).toHaveBeenCalledTimes(2);
  });

  it('never offers to close the final tab', () => {
    render(
      <ApplicationTabControl
        tabs={[tabs[0]]}
        activeTabId="monitoring"
        onActivate={() => undefined}
        onRequestClose={() => undefined}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Close Monitoring' })).toBeNull();
  });

  it('keeps inactive panels mounted while hiding them', () => {
    render(
      <ApplicationTabControl
        tabs={tabs}
        activeTabId="monitoring"
        onActivate={() => undefined}
        renderPanel={(tab) => <span>{tab.label} contents</span>}
      />,
    );

    expect(screen.getByText('Monitoring contents')).toBeTruthy();
    expect(screen.getByText('Trading contents')).toBeTruthy();
    expect(screen.getByText('Trading contents').closest('[role="tabpanel"]')).toHaveAttribute('hidden');
  });

  it('makes rename and reorder independent optional behaviors', () => {
    const onRename = vi.fn();
    const onReorder = vi.fn();
    const { container } = render(
      <ApplicationTabControl
        tabs={tabs}
        activeTabId="monitoring"
        onActivate={() => undefined}
        onRename={(tab, label) => onRename(tab.id, label)}
        onReorder={onReorder}
      />,
    );

    fireEvent.doubleClick(screen.getByRole('tab', { name: 'Monitoring' }));
    const input = screen.getByRole('textbox', { name: 'Rename Monitoring' });
    fireEvent.change(input, { target: { value: 'Risk watch' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onRename).toHaveBeenCalledWith('monitoring', 'Risk watch');

    const source = screen.getByRole('tab', { name: 'Monitoring' });
    const target = screen.getByRole('tab', { name: 'Trading' });
    const viewport = container.querySelector('.ui-horizontal-overflow-scroller__viewport')!;
    vi.spyOn(viewport, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 32));
    vi.spyOn(source, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 90, 32));
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 90, 32));
    const pointer = (node: EventTarget, type: string, pointerId: number, clientX: number, clientY: number) =>
      fireEvent(node, Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY }), { pointerId }));
    pointer(source, 'pointerdown', 1, 45, 16);
    pointer(document, 'pointermove', 1, 145, 16);
    pointer(document, 'pointerup', 1, 145, 60);
    expect(onReorder).not.toHaveBeenCalled();
    pointer(source, 'pointerdown', 2, 45, 16);
    pointer(document, 'pointermove', 2, 145, 16);
    pointer(document, 'pointerup', 2, 145, 16);
    expect(onReorder).toHaveBeenCalledWith('monitoring', 'trading');
  });

  it('collapses a group without losing its mounted panels or hiding its active tab', () => {
    const grouped = tabs.map(tab => ({ ...tab, groupId: 'research' }));
    const group = { id: 'research', label: 'Research' };
    const onGroupsChange = vi.fn();
    const props = {
      tabs: grouped, activeTabId: 'monitoring', onActivate: () => undefined,
      onGroupsChange, renderPanel: (tab: typeof grouped[number]) => <input aria-label={tab.label + ' draft'} />,
    };
    const { rerender } = render(<ApplicationTabControl {...props} groups={[group]} />);
    const retained = screen.getByLabelText('Trading draft');
    fireEvent.change(retained, { target: { value: 'Existing draft' } });
    fireEvent.click(screen.getByRole('button', { name: 'Research' }));
    expect(onGroupsChange).toHaveBeenCalledWith([{ ...group, collapsed: true }], grouped);
    rerender(<ApplicationTabControl {...props} groups={[{ ...group, collapsed: true }]} />);
    expect(screen.getByRole('tab', { name: 'Monitoring' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('tab', { name: 'Trading' })).toBeNull();
    expect(screen.getByLabelText('Trading draft')).toBe(retained);
    expect(retained).toHaveValue('Existing draft');
    rerender(<ApplicationTabControl {...props} grouping={false} groups={[{ ...group, collapsed: true }]} />);
    expect(screen.getByRole('tab', { name: 'Trading' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Research/ })).toBeNull();
    rerender(<ApplicationTabControl {...props} groups={[{ ...group, collapsed: true }]} />);
    expect(screen.queryByRole('tab', { name: 'Trading' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Research (2)' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps visual and keyboard order in sync for vertical, selected-first tabs', () => {
    const onActivate = vi.fn();
    const onReorder = vi.fn();
    render(<ApplicationTabControl tabs={tabs} activeTabId="trading" onActivate={onActivate}
      placement="start" selectedFirst activationMode="manual" onReorder={onReorder} />);
    expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical');
    const [trading, monitoring] = screen.getAllByRole('tab');
    expect(trading).toHaveAccessibleName('Trading');
    trading.focus();
    fireEvent.keyDown(trading, { key: 'ArrowDown' });
    expect(monitoring).toHaveFocus();
    expect(onActivate).not.toHaveBeenCalled();
    fireEvent.keyDown(monitoring, { key: 'Enter' });
    expect(onActivate).toHaveBeenCalledWith(tabs[0]);
    fireEvent.keyDown(monitoring, { key: 'ArrowDown', altKey: true, shiftKey: true });
    expect(onReorder).toHaveBeenCalledWith('monitoring', 'trading');
  });

  it('keeps close and move-to-window as independent opt-in actions', () => {
    const onRequestClose = vi.fn();
    const onMoveToNewWindow = vi.fn();
    render(
      <ApplicationTabControl
        tabs={tabs}
        activeTabId="monitoring"
        onActivate={() => undefined}
        onRequestClose={onRequestClose}
        onMoveToNewWindow={onMoveToNewWindow}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Close Monitoring' }));
    expect(onRequestClose).toHaveBeenCalledWith(tabs[0]);
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Trading' }), { key: 'Delete' });
    expect(onRequestClose).toHaveBeenLastCalledWith(tabs[1]);

    fireEvent.contextMenu(screen.getByRole('tab', { name: 'Trading' }), { clientX: 20, clientY: 20 });
    fireEvent.click(screen.getByRole('menuitem', { name: 'Move to new window' }));
    expect(onMoveToNewWindow).toHaveBeenCalledWith(tabs[1]);
  });

  it('opens and closes the uncontrolled add popup through the shared tab actions', () => {
    render(<ApplicationTabControl tabs={tabs} activeTabId="monitoring" onActivate={() => {}}
      addPopup={{
        renderTrigger: ({ open, setOpen }) => <button onClick={() => setOpen(!open)}>Add tab</button>,
        renderPopup: ({ close }) => <button onClick={close}>Dismiss choices</button>,
      }}
    />);
    const trigger = screen.getByRole('button', { name: 'Add tab' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss choices' }));
    expect(screen.queryByRole('button', { name: 'Dismiss choices' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add tab' })).toBe(trigger);
  });

  it('supports an optional controlled add popup', () => {
    const onOpenChange = vi.fn();
    render(
      <ApplicationTabControl
        tabs={tabs}
        activeTabId="monitoring"
        onActivate={() => undefined}
        addPopup={{
          open: true,
          onOpenChange,
          renderTrigger: ({ setOpen }) => (
            <button type="button" onClick={() => setOpen(false)}>Add tab</button>
          ),
          renderPopup: () => <div>Tab choices</div>,
        }}
      />,
    );

    expect(screen.getByText('Tab choices')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add tab' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
