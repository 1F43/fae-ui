/** Provides choices and class for filter toolbar. */

import { attachFilterChips, type ChoiceSettings } from './choices';
import { mountElement } from './control';
import { createHorizontalOverflowScroller, type HorizontalOverflowSettings } from './horizontalOverflowScroller';

export interface FilterToolbarSettings<T extends string = string> extends ChoiceSettings<T>, Omit<HorizontalOverflowSettings, 'content'> {}

export function attachFilterToolbar<T extends string>(root: HTMLElement, initial: FilterToolbarSettings<T>) {
  const content = root.ownerDocument.createElement('div');
  const scroll = createHorizontalOverflowScroller(root, { ...initial, content });
  const choices = attachFilterChips(content, { ...initial, className: undefined });
  function setClass(settings: FilterToolbarSettings<T>) {
    root.className = ['ui-filter-toolbar', settings.className].filter(Boolean).join(' ');
  }
  setClass(initial);
  return {
    update(next: FilterToolbarSettings<T>) {
      setClass(next);
      choices.update({ ...next, className: undefined });
      scroll.update({ ...next, content });
    },
    dispose() { choices.dispose(); scroll.dispose(); },
  };
}

export function createFilterToolbar<T extends string>(host: HTMLElement, settings: FilterToolbarSettings<T>) {
  return mountElement(host, 'div', attachFilterToolbar<T>, settings);
}
