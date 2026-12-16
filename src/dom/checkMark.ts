/** Toggles the checkmark and its visibility so controls can indicate checked state. */

export function createCheckMark(doc: Document, mixed = false) {
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', 'var(--icon-stroke-bold, 2)');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('ui-check-mark');
  for (const [name, d] of [['check', 'M3 8.25 6.55 11.6 13.1 4.45'], ['mixed', 'M3 8h10']]) {
    if (!mixed && name === 'mixed') continue;
    const path = doc.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', d);
    path.setAttribute('pathLength', '1');
    path.setAttribute('data-mark', name);
    svg.append(path);
  }
  return svg;
}
