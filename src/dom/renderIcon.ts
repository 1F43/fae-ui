/** Builds SVG nodes from shared icon definitions for browser controls. */

import type { IconTree } from './iconTree';
export function renderIcon(doc: Document, shape: IconTree): SVGElement | HTMLElement {
  const el =
    shape.tag === 'span'
      ? doc.createElement('span')
      : doc.createElementNS('http://www.w3.org/2000/svg', shape.tag === 'fragment' ? 'g' : shape.tag);
  for (const [key, v] of Object.entries(shape.attrs ?? {})) {
    if (key === 'style') {
      for (const [prop, value] of Object.entries(v as Record<string, string | number>))
        el.style.setProperty(
          prop.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()),
          typeof value === 'number' ? value + 'px' : value,
        );
    } else {
      const attr =
        key === 'className'
          ? 'class'
          : ['viewBox', 'preserveAspectRatio'].includes(key)
            ? key
            : key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
      el.setAttribute(attr, String(v));
    }
  }
  el.append(...shape.children.map((child) => (typeof child === 'string' ? child : renderIcon(doc, child))));
  return el;
}
