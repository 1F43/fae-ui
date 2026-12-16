/** Checks that tab panel motion animates only changed content and cancels stale transitions on a reused host. */

import { expect, it, vi } from 'vitest';
import { createContentTransition } from '../panelMotion';
import { createTabs } from '../tabSelector';

it.each([
  ['horizontal', 'ltr', '320px 0'],
  ['horizontal', 'rtl', '-320px 0'],
  ['vertical', 'ltr', '0 160px'],
] as const)('slides adjacent panels and reverses in place (%s, %s)', (orientation, direction, offset) => {
  const host = document.body.appendChild(document.createElement('div'));
  const options = ['first', 'second'].map(value => ({ value, label: value, panel: value }));
  const settings = { options, orientation, value: 'first' };
  const tabs = createTabs(host, settings);
  const root = host.firstElementChild as HTMLElement;
  root.style.direction = direction;
  const [first, second] = host.querySelectorAll<HTMLElement>('[role=tabpanel]');
  const panels = first.parentElement!;
  Object.defineProperties(panels, { clientWidth: { value: 320 }, clientHeight: { value: 160 } });
  const animate = vi.fn(() => ({ cancel: vi.fn(), reverse: vi.fn() } as unknown as Animation));
  first.animate = second.animate = animate;
  try {
    tabs.update({ ...settings, value: 'second' });
    expect(animate).toHaveBeenLastCalledWith([{ translate: offset }, { translate: '0 0' }], expect.anything());
    expect(first.hidden).toBe(false);
    expect(first.inert).toBe(true);
    expect(second.hidden).toBe(false);
    tabs.update(settings);
    expect(animate).toHaveBeenCalledTimes(2);
    for (const animation of animate.mock.results) expect(animation.value.reverse).toHaveBeenCalledOnce();
    tabs.update({ ...settings, value: 'second', animatePanels: false });
    expect(second.hidden).toBe(false);
    expect(first.hidden).toBe(true);
    expect(panels).not.toHaveAttribute('data-tab-sliding');
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    tabs.update(settings);
    expect(first.hidden).toBe(false);
    expect(second.hidden).toBe(true);
    expect(animate).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
    tabs.dispose();
    host.remove();
  }
});

it('animates only changed content and cancels stale transitions on a reused host', () => {
  const host = document.createElement('section');
  const animate = vi.fn(() => ({ cancel: vi.fn() } as unknown as Animation));
  host.animate = animate;
  const pages = createContentTransition(host, ['overview', 'settings'], 'vertical');
  pages.update('overview');
  pages.update('overview');
  expect(animate).not.toHaveBeenCalled();
  pages.update('settings');
  expect(animate).toHaveBeenCalledWith([
    { translate: '0 calc(1 * var(--ui-control-height))', opacity: 0 },
    { translate: '0 0', opacity: 1 },
  ], expect.anything());
  pages.update('overview');
  expect(animate.mock.results[0].value.cancel).toHaveBeenCalledOnce();
  pages.dispose();
  expect(animate.mock.results[1].value.cancel).toHaveBeenCalledOnce();
});
