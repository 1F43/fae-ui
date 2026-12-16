/** Manages resize updates for application tab rows. */

export function bindApplicationTabRows(strip: HTMLElement, onResize: () => void) {
  const doc = strip.ownerDocument;
  const rows: HTMLElement[] = [];
  const add = doc.createElement('div');
  add.className = 'application-tab-control__row-add';
  const Observer = doc.defaultView?.ResizeObserver;
  const observer = Observer && new Observer(onResize);
  let measured = new Set<HTMLElement>();

  function place(host: HTMLElement, nodes: readonly Node[]) {
    const target = host as HTMLElement & { moveBefore?(node: Node, anchor: Node | null): void };
    nodes.forEach((node, index) => {
      if (host.childNodes[index] === node) return;
      const anchor = host.childNodes[index] ?? null;
      if (node.isConnected && target.isConnected && target.moveBefore) target.moveBefore(node, anchor);
      else host.insertBefore(node, anchor);
    });
  }

  function reset() {
    if (!strip.hasAttribute('data-tab-rows')) return;
    for (const row of rows) {
      for (const child of Array.from(row.childNodes)) {
        if (child === add) strip.append(...Array.from(add.childNodes));
        else strip.append(child);
      }
      row.remove();
    }
    if (add.parentNode) {
      strip.append(...Array.from(add.childNodes));
      add.remove();
    }
    rows.length = 0;
    observer?.disconnect();
    measured.clear();
    delete strip.dataset.tabRows;
  }

  function measureRows(nodes: readonly HTMLElement[]) {
    const style = doc.defaultView!.getComputedStyle(strip);
    const pixels = (value: string) => Number.parseFloat(value) || 0;
    const available = strip.getBoundingClientRect().width - pixels(style.paddingLeft) - pixels(style.paddingRight);
    if (available <= 0) return;
    const gap = pixels(style.columnGap);
    const lines: HTMLElement[][] = [[]];
    const widths = nodes.map(node => node.getBoundingClientRect().width);
    let used = 0;
    for (const [index, node] of nodes.entries()) {
      const width = widths[index];
      const bundleWidth = node.dataset.tabGroupHeader && node.dataset.tabGroupHeader === nodes[index + 1]?.dataset.tabGroup
        ? width + gap + widths[index + 1] : width;
      let row = lines[lines.length - 1];
      if (row.length && used + gap + bundleWidth > available + .25) {
        row = [];
        lines.push(row);
        used = 0;
      }
      if (row.length) used += gap;
      row.push(node);
      used += width;
    }
    return lines;
  }

  return {
    update(tabs: readonly HTMLElement[], trigger: Node | undefined, selected: HTMLElement | undefined,
      { bottom, stacked, attachSelected }: { bottom: boolean; stacked: boolean; attachSelected: boolean }) {
      strip.dataset.tabRows = '';
      for (const tab of tabs) if (!tab.parentNode) strip.append(tab);
      if (trigger) {
        if (add.firstChild !== trigger) add.replaceChildren(trigger);
        if (!add.parentNode) strip.append(add);
      } else add.remove();

      const nodes = trigger ? [...tabs, add] : tabs;
      const next = new Set(stacked ? [] : nodes);
      for (const node of measured) if (!next.has(node)) observer?.unobserve(node);
      for (const node of next) if (!measured.has(node)) observer?.observe(node);
      measured = next;

      const natural = stacked ? nodes.map(node => [node]) : measureRows(nodes);
      if (!natural) return tabs;
      const selectedRow = attachSelected && selected ? natural.findIndex(row => row.includes(selected)) : -1;
      let ordered = natural;
      if (selectedRow >= 0) {
        if (stacked) {
          const [active] = natural.splice(selectedRow, 1);
          natural.splice(bottom ? 0 : natural.length, 0, active);
        } else {
          const pivot = selectedRow + (bottom ? 0 : 1);
          ordered = [...natural.slice(pivot), ...natural.slice(0, pivot)];
        }
      }
      const focused = doc.activeElement;
      for (let index = 0; index < ordered.length; index++) {
        let row = rows[index];
        if (!row) {
          row = doc.createElement('div');
          row.className = 'application-tab-control__row';
          row.setAttribute('role', 'presentation');
          rows.push(row);
          strip.append(row);
        }
        place(row, ordered[index]);
      }
      for (const row of rows.splice(ordered.length)) row.remove();
      if (focused instanceof doc.defaultView!.HTMLElement && strip.contains(focused) && doc.activeElement === doc.body)
        focused.focus({ preventScroll: true });
      return ordered.flat().filter(node => node !== add);
    },
    reset,
    dispose() { observer?.disconnect(); },
  };
}
