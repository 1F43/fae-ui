/** Manages resize updates and scroll updates for popup position. */

export function trackPopupPosition(
  anchor: HTMLElement,
  popup: HTMLElement,
  position: () => void,
  options: { deferResize?: boolean; trackScroll?: () => boolean } = {},
) {
  const win = anchor.ownerDocument.defaultView!;
  const events = new win.AbortController();
  const { signal } = events;
  let frame: number | undefined;

  function schedule() {
    if (signal.aborted || frame !== undefined) return;
    frame = win.requestAnimationFrame(() => {
      frame = undefined;
      position();
    });
  }

  const resize = options.deferResize ? schedule : position;
  win.addEventListener('resize', resize, { signal });
  win.addEventListener('scroll', event => {
    if (options.trackScroll?.() === false || event.composedPath().includes(popup)) return;
    schedule();
  }, { capture: true, passive: true, signal });
  const observer = win.ResizeObserver && new win.ResizeObserver(resize);
  observer?.observe(anchor);
  observer?.observe(popup);
  return {
    signal,
    schedule,
    observe(element: HTMLElement) { observer?.observe(element); },
    dispose() {
      events.abort();
      observer?.disconnect();
      if (frame !== undefined) win.cancelAnimationFrame(frame);
    },
  };
}
