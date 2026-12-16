/** Manages visibility for dropdown chevron. */

import { chevronDownPath } from './icons/navigation';
export { chevronDownPath as dropdownChevronPath } from './icons/navigation';

export function createDropdownChevron(doc: Document, direction: 'down' | 'right' | 'left' | 'top' = 'down') {
  const ns = 'http://www.w3.org/2000/svg',
    svg = doc.createElementNS(ns, 'svg'),
    path = doc.createElementNS(ns, 'path');
  svg.setAttribute('class', 'app-dropdown-chevron');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.dataset.direction = direction;
  path.setAttribute('d', chevronDownPath);
  svg.append(path);
  return svg;
}

export function setChevronOpen(arrow: SVGElement, open: boolean) {
  if (open) arrow.dataset.open = 'true';
  else delete arrow.dataset.open;
}
