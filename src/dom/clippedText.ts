/** Detects overflowing label text so previews can show the full value when needed. */

const OVERFLOW_TOLERANCE = 1;
function hasOverflow(element: HTMLElement): boolean {
  return (
    element.scrollWidth > element.clientWidth + OVERFLOW_TOLERANCE ||
    element.scrollHeight > element.clientHeight + OVERFLOW_TOLERANCE
  );
}

function hasClippedText(element: HTMLElement): boolean {
  if (typeof element.ownerDocument.createRange !== 'function') return false;
  const bounds = element.getBoundingClientRect();
  if (bounds.width <= 0 || bounds.height <= 0) return false;

  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  const clipped = Array.from(range.getClientRects?.() ?? []).some(
    (rect) =>
      rect.left < bounds.left - OVERFLOW_TOLERANCE ||
      rect.right > bounds.right + OVERFLOW_TOLERANCE ||
      rect.top < bounds.top - OVERFLOW_TOLERANCE ||
      rect.bottom > bounds.bottom + OVERFLOW_TOLERANCE,
  );
  range.detach();
  return clipped;
}

export function isContentClipped(trigger: HTMLElement): boolean {
  if (hasOverflow(trigger) || hasClippedText(trigger)) return true;
  return Array.from(trigger.querySelectorAll<HTMLElement>('*')).some(hasOverflow);
}

export function getTriggerText(trigger: HTMLElement): string {
  return (trigger.innerText || trigger.textContent || '').replace(/\s+/g, ' ').trim();
}
