/** Checks that tab selector updates labels, skips disabled tabs, and preserves a mounted custom label. */

import { describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import { createLocaleScope } from '@fae-suite/core/locale';
import { createTabSelector, type TabSelectorOptions } from '../index';
import { defineTabSelector, type TabSelectorElement } from '../../element';
import { TabSelector } from '../../vue';

const items = [{ value: 'a', label: 'First' }, { value: 'b', label: 'Closed', disabled: true }, { value: 'c', label: 'Third' }];
describe('tab selector integrations', () => {
  it('updates labels, skips disabled tabs, and preserves a mounted custom label', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const localeScope = createLocaleScope();
    const label = document.createElement('strong');
    const options: TabSelectorOptions = { options: [...items, { value: 'd', label }], onChange: vi.fn(), value: 'a', localeScope };
    const selector = createTabSelector(host, options);
    const first = host.querySelector<HTMLButtonElement>('[role=tab]')!;
    first.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }));
    expect(options.onChange).toHaveBeenCalledWith('c');
    expect(document.activeElement?.textContent).toBe('Third');
    selector.update({ ...options, value: 'c' });
    localeScope.setLocale('fr');
    expect(host.querySelector('[aria-selected=true]')?.textContent).toBe('Third');
    expect(host.querySelector('strong')).toBe(label);
    expect(host.querySelector('button')?.getAttribute('aria-label')).not.toBe('Scroll tabs left');
    selector.dispose();
    expect(host.childElementCount).toBe(0);
    host.remove();
  });

  it('mounts, updates and disposes the Vue adapter', async () => {
    const host = document.createElement('div');
    const value = ref('a');
    const app = createApp({ setup: () => () => h(TabSelector, {
      settings: { value: value.value, options: items },
      onChange: (selected: string) => { value.value = selected; },
    }) });
    app.mount(host);
    await nextTick();
    host.querySelector<HTMLButtonElement>('[data-tab-value=c]')!.click();
    await nextTick();
    expect(host.querySelector('[aria-selected=true]')?.textContent).toBe('Third');
    app.unmount();
    expect(host.childElementCount).toBe(0);
  });

  it('upgrades an already configured custom element and emits its new selection', () => {
    const host = document.createElement('ui-test-tab-selector') as TabSelectorElement;
    host.settings = { value: 'a', options: items };
    document.body.append(host);
    defineTabSelector('ui-test-tab-selector');
    const listener = vi.fn();
    host.addEventListener('selection-change', listener);
    host.querySelector<HTMLButtonElement>('[data-tab-value=c]')!.click();
    expect(listener.mock.calls[0][0].detail).toBe('c');
    host.remove();
    expect(host.childElementCount).toBe(0);
  });
});
