/** Checks normalize context menu items results for normalize context menu items. */

import { describe, expect, it } from 'vitest';
import type { ContextMenuItem } from '../ContextMenu';
import { normalizeContextMenuItems } from '../../../dom/normalizeContextMenuItems';

const title: ContextMenuItem = { header: true, label: 'Title' };
const action: ContextMenuItem = { label: 'Action' };
const disabled: ContextMenuItem = { label: 'Disabled', disabled: true };
const separator: ContextMenuItem = { separator: true };

describe('normalizeContextMenuItems', () => {
  it.each([
    { name: 'empty menu', input: [], expected: [] },
    { name: 'empty groups', input: [separator, separator], expected: [] },
    { name: 'leading group', input: [separator, action], expected: [action] },
    { name: 'trailing groups', input: [action, separator, separator], expected: [action] },
    { name: 'duplicate boundary', input: [action, separator, separator, disabled], expected: [action, separator, disabled] },
    { name: 'explicit title boundary', input: [title, separator, action], expected: [title, separator, action] },
    { name: 'no implicit title boundary', input: [title, action], expected: [title, action] },
    { name: 'title only', input: [title], expected: [title] },
  ])('normalizes $name without changing content or mutating input', ({ input, expected }) => {
    const original = input.slice();
    const result = normalizeContextMenuItems(Object.freeze(input));
    expect(result).toEqual(expected);
    result.forEach((item, index) => expect(item).toBe(expected[index]));
    expect(input).toEqual(original);
    expect(normalizeContextMenuItems(result)).toEqual(expected);
  });
});
