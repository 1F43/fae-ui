/** Measures the rows and available space used to size option-list popups. */

import { themePixels } from '@fae-suite/core';

export function optionListMetrics(list: HTMLElement, viewport: HTMLElement) {
  const style = list.ownerDocument.defaultView!.getComputedStyle(list);
  const padding = parseFloat(style.paddingBlockStart) || 0;
  const row = themePixels(style, '--option-row-estimate', 32);
  const group = themePixels(style, '--option-group-estimate', 33);
  return {
    initialRect: {
      width: viewport.clientWidth || themePixels(style, '--combobox-min-width', 120),
      height: viewport.clientHeight || themePixels(style, '--combobox-max-height', 320),
    },
    gap: parseFloat(style.rowGap) || 0,
    paddingStart: padding,
    paddingEnd: padding,
    row,
    group,
  };
}
