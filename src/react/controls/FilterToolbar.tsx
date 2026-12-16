/** Mounts the browser filter toolbar in React and connects it to the component lifecycle. */

import { attachFilterToolbar } from '../../dom/filterToolbar';
import type { HorizontalOverflowSettings } from '../../dom/horizontalOverflowScroller';
import type { FilterChipsProps } from './FilterChips';
import { NativeChoices } from './NativeChoices';

export interface FilterToolbarProps<T extends string> extends FilterChipsProps<T>, Omit<HorizontalOverflowSettings, 'content'> {}

export function FilterToolbar<T extends string>(props: FilterToolbarProps<T>) {
  return <NativeChoices attach={attachFilterToolbar} settings={{ ...props, onChange: value => props.onChange(value as T) }} />;
}
