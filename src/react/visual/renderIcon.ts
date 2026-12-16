/** Converts an icon tree into React elements so JSX controls can use shared icon definitions. */

import { createElement, type ReactElement } from 'react';
import type { IconTree } from '../../dom/iconTree';

export function renderIcon(node: IconTree, key = 0): ReactElement {
  return createElement(
    node.tag === 'fragment' ? 'g' : node.tag,
    { ...node.attrs, key },
    ...node.children.map((child, i) => (typeof child === 'string' ? child : renderIcon(child, i))),
  );
}
