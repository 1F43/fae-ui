/** Builds the popup elements shared by the calendar and time pickers. */

export function createPopupNodes(doc: Document, elements: Map<string, HTMLElement>, enabled: () => boolean) {
  const seen = new Set<string>();
  function el<K extends keyof HTMLElementTagNameMap>(key: string, tag: K, className = '') {
    let node = elements.get(key);
    if (!node) {
      node = doc.createElement(tag);
      elements.set(key, node);
    }
    seen.add(key);
    node.className = className;
    return node as HTMLElementTagNameMap[K];
  }
  function children(parent: HTMLElement, nodes: HTMLElement[]) {
    nodes.forEach((node, i) => {
      if (parent.children[i] !== node) parent.insertBefore(node, parent.children[i] ?? null);
    });
    while (parent.children.length > nodes.length) parent.lastElementChild!.remove();
    return parent;
  }
  function text(key: string, tag: 'span' | 'strong' | 'small', value: string, cls = '') {
    const node = el(key, tag, cls);
    node.textContent = value;
    return node;
  }
  function button(key: string, title: string, action: () => void, cls = '', aria?: string) {
    const node = el(key, 'button', cls);
    node.type = 'button';
    if (node.textContent !== title) node.textContent = title;
    node.onclick = () => {
      if (enabled()) action();
    };
    if (aria) node.setAttribute('aria-label', aria);
    else node.removeAttribute('aria-label');
    return node;
  }
  function section(key: string, cls: string, nodes: HTMLElement[]) {
    return children(el(key, 'div', cls), nodes);
  }
  return { seen, el, children, text, button, section };
}
