/** Manages visibility for application tab outline. */

const svgNamespace = 'http://www.w3.org/2000/svg';

export function bindApplicationTabOutline(frame: HTMLElement, viewport: HTMLElement) {
  const doc = frame.ownerDocument;
  const svg = doc.createElementNS(svgNamespace, 'svg');
  const visible = doc.createElementNS(svgNamespace, 'svg');
  const fill = doc.createElementNS(svgNamespace, 'path');
  const stroke = doc.createElementNS(svgNamespace, 'path');
  const gutters = doc.createElementNS(svgNamespace, 'path');
  const baseline = doc.createElementNS(svgNamespace, 'path');
  svg.classList.add('application-tab-control__outline');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  fill.classList.add('application-tab-control__outline-fill');
  baseline.classList.add('application-tab-control__outline-baseline');
  visible.append(fill, stroke);
  svg.append(visible, gutters, baseline);

  function hide() {
    svg.remove();
  }

  function attribute(node: SVGElement, name: string, value: string) {
    if (node.getAttribute(name) !== value) node.setAttribute(name, value);
  }

  function update(tab: HTMLElement | undefined, bottom: boolean) {
    if (svg.parentNode !== frame) frame.append(svg);
    const box = frame.getBoundingClientRect();
    const lane = viewport.getBoundingClientRect();
    const viewWidth = lane.width;
    if (viewWidth <= 0 || box.height <= 0) return;

    const style = doc.defaultView!.getComputedStyle(svg);
    const weight = Number.parseFloat(style.strokeWidth) || 0;
    const left = lane.left - box.left;
    const right = lane.right - box.left;
    const seam = bottom ? weight / 2 : box.height - weight / 2;
    const crossing = `M0 ${seam} H${box.width}`;
    const rect = tab?.getBoundingClientRect();
    const tabStyle = tab && rect && rect.right > lane.left && rect.left < lane.right
      ? doc.defaultView!.getComputedStyle(tab) : undefined;
    const capRadius = tabStyle ? Number.parseFloat(bottom ? tabStyle.borderBottomLeftRadius : tabStyle.borderTopLeftRadius) || 0 : 0;
    attribute(baseline, 'd', crossing);
    attribute(gutters, 'd', `M0 ${seam} H${left} M${right} ${seam} H${box.width}`);
    attribute(visible, 'x', String(left));
    attribute(visible, 'width', String(viewWidth));
    attribute(visible, 'height', String(box.height));
    attribute(visible, 'viewBox', `${left} 0 ${viewWidth} ${box.height}`);

    if (!tabStyle || !rect) {
      attribute(stroke, 'd', crossing);
      fill.removeAttribute('d');
      return;
    }
    const crown = bottom ? rect.bottom - box.top - weight / 2 : rect.top - box.top + weight / 2;
    const height = Math.abs(seam - crown);
    const radius = Math.min(capRadius, rect.width / 2, height * .46);
    const span = Math.min(radius * 1.45, height * .58);
    const rise = Math.min(span * .72, height - radius);
    const direction = bottom ? 1 : -1;
    const capWall = crown - direction * radius;
    const footWall = seam + direction * rise;
    const footHandle = seam + direction * rise * .36;
    const turn = bottom ? 0 : 1;
    const a = rect.left - box.left;
    const b = rect.right - box.left;
    const from = a - span;
    const to = b + span;
    const contour = [
      `M${Math.min(0, from)} ${seam} H${from}`,
      `C${a - span * .3} ${seam} ${a} ${footHandle} ${a} ${footWall}`,
      `V${capWall} A${radius} ${radius} 0 0 ${turn} ${a + radius} ${crown}`,
      `H${b - radius} A${radius} ${radius} 0 0 ${turn} ${b} ${capWall}`,
      `V${footWall} C${b} ${footHandle} ${b + span * .3} ${seam} ${to} ${seam}`,
      `H${Math.max(box.width, to)}`,
    ].join(' ');
    const panelEdge = bottom ? 0 : box.height;
    attribute(stroke, 'd', contour);
    attribute(fill, 'd', `${contour} V${panelEdge} H${Math.min(0, from)} Z`);
  }

  return { update, hide };
}
