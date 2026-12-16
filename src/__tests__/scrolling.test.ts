import { expect, it, vi } from 'vitest';
import { bindApplicationTabOutline } from '../dom/applicationTabs/outline';
import { createOptionList } from '../dom/optionList';

it('inserts the virtual option window before measuring its rows', () => {
  const viewport = document.body.appendChild(document.createElement('div'));
  const list = viewport.appendChild(document.createElement('div'));
  Object.defineProperties(viewport, { offsetWidth: { value: 200 }, offsetHeight: { value: 160 } });
  const measurements: number[] = [];
  const results = createOptionList(list, viewport, () => {
    const row = document.createElement('button');
    Object.defineProperty(row, 'offsetHeight', {
      get() { measurements.push(list.childElementCount); return 32; },
    });
    return row;
  }, () => 499, () => {});
  try {
    results.reset(Array.from({ length: 500 }, (_, i) => ({ value: String(i), label: String(i) })));
    expect(list.childElementCount).toBeLessThan(20);
    expect(results.row(499)).toHaveAttribute('aria-posinset', '500');
    expect(measurements.length).toBeGreaterThan(1);
    expect(new Set(measurements)).toEqual(new Set([list.childElementCount]));
  } finally {
    results.clear();
    viewport.remove();
  }
});

it('only updates the moving parts of the application tab outline', () => {
  const frame = document.createElement('div');
  const viewport = frame.appendChild(document.createElement('div'));
  const tab = viewport.appendChild(document.createElement('button'));
  frame.getBoundingClientRect = viewport.getBoundingClientRect = () => new DOMRect(0, 0, 300, 40);
  const bounds = vi.fn(() => new DOMRect(40, 0, 80, 40));
  tab.getBoundingClientRect = bounds;
  const outline = bindApplicationTabOutline(frame, viewport);
  outline.update(tab, false);
  const observer = new MutationObserver(() => {});
  observer.observe(frame, { subtree: true, attributes: true });
  outline.update(tab, false);
  expect(observer.takeRecords()).toHaveLength(0);
  bounds.mockReturnValue(new DOMRect(20, 0, 80, 40));
  outline.update(tab, false);
  expect(observer.takeRecords().map(record => record.attributeName)).toEqual(['d', 'd']);
  observer.disconnect();
  outline.hide();
});
