/** Manages pointer gestures and pointer movement for long press. */

export function bindLongPress(
  root: HTMLElement,
  delay: () => number | false,
  onPress: (event: PointerEvent) => void,
) {
  const win = root.ownerDocument.defaultView!;
  const events = new win.AbortController();
  const { signal } = events;
  let pointer: PointerEvent | undefined;
  let timer: number | undefined;
  function cancel() {
    win.clearTimeout(timer);
    pointer = undefined;
  }
  root.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' || !event.isPrimary) return;
    cancel();
    const duration = delay();
    if (duration === false) return;
    pointer = event;
    timer = win.setTimeout(() => {
      if (pointer !== event) return;
      pointer = undefined;
      onPress(event);
    }, Math.max(0, duration));
  }, { signal });
  root.addEventListener('pointermove', event => {
    if (pointer?.pointerId === event.pointerId &&
      Math.hypot(pointer.clientX - event.clientX, pointer.clientY - event.clientY) > 10) cancel();
  }, { signal });
  const finish = (event: PointerEvent) => { if (pointer?.pointerId === event.pointerId) cancel(); };
  root.addEventListener('pointerup', finish, { signal });
  root.addEventListener('pointercancel', finish, { signal });
  root.addEventListener('pointerleave', finish, { signal });
  return { cancel, dispose() { cancel(); events.abort(); } };
}
