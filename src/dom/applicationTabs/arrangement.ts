/** Defines application tab arrangement fields for appearance, layout, and placement. */

export interface ApplicationTabArrangement {
  appearance?: 'underline' | 'underline-only' | 'attached' | 'browser' | 'pill' | 'islands';
  layout?: 'scroll' | 'wrap' | 'stack';
  placement?: 'top' | 'bottom' | 'start' | 'end';
  selectedFirst?: boolean;
  selectedRowAtPanel?: boolean;
  reorderable?: boolean;
  activationMode?: 'automatic' | 'manual';
  shouldFocusWrap?: boolean;
  animatePanels?: boolean;
}

export function arrangeApplicationTabs<T extends { id: string }>(
  tabs: readonly T[], activeId: string, selectedFirst = false,
): readonly T[] {
  if (!selectedFirst) return tabs;
  const index = tabs.findIndex(tab => tab.id === activeId);
  if (index < 1) return tabs;
  return [tabs[index], ...tabs.slice(0, index), ...tabs.slice(index + 1)];
}

export function applicationTabLayout(settings: ApplicationTabArrangement) {
  const placement = settings.placement ?? 'top';
  return placement === 'start' || placement === 'end' ? 'stack' : settings.layout ?? 'scroll';
}
