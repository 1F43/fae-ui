/** Moves focus among enabled buttons while keeping one group member in the tab order. */

import { navigationIndex, navigationKey } from '@fae-suite/core/navigation';
export function bindRovingButtons(root: HTMLElement, buttons: () => readonly HTMLButtonElement[]) {
  let current: HTMLButtonElement | undefined;
  let enabled = false;
  let vertical = false;
  const previous = new Map<HTMLButtonElement, string | null>();
  const eligible = (button: HTMLButtonElement) => !button.matches(':disabled, [hidden], [aria-disabled="true"]');
  function apply(preferred?: HTMLButtonElement) {
    const ordered = enabled ? buttons() : [];
    const retained = new Set(ordered);
    for (const [button, tabIndex] of previous) {
      if (retained.has(button)) continue;
      if (tabIndex === null) button.removeAttribute('tabindex');
      else button.setAttribute('tabindex', tabIndex);
      previous.delete(button);
    }
    current = current && retained.has(current) && eligible(current) ? current
      : preferred && retained.has(preferred) && eligible(preferred) ? preferred : ordered.find(eligible);
    for (const button of ordered) {
      if (!previous.has(button)) previous.set(button, button.getAttribute('tabindex'));
      const tabIndex = button === current ? 0 : -1;
      if (button.tabIndex !== tabIndex) button.tabIndex = tabIndex;
    }
  }
  function focus(event: FocusEvent) {
    const target = buttons().find(button => button === event.target);
    if (!target) return;
    current = target;
    apply();
  }
  function keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const ordered = buttons().filter(eligible);
    const index = ordered.findIndex(button => button === event.target);
    if (index === -1) return;
    const rtl = root.ownerDocument.defaultView?.getComputedStyle(root).direction === 'rtl';
    const next = navigationIndex(navigationKey(event.key, vertical, rtl), index, ordered.length);
    if (next === undefined) return;
    event.preventDefault();
    ordered[next].focus();
  }
  function update(next: boolean, axis = false, preferred?: HTMLButtonElement) {
    if (enabled !== next) {
      enabled = next;
      if (enabled) {
        root.addEventListener('focusin', focus);
        root.addEventListener('keydown', keydown);
      } else {
        root.removeEventListener('focusin', focus);
        root.removeEventListener('keydown', keydown);
      }
    }
    vertical = axis;
    apply(preferred);
  }
  return { update, dispose: () => update(false) };
}
