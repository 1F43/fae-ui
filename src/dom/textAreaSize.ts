/** Measures text area content and updates the field height as input changes. */

export interface TextAreaSizeSettings {
  autosize?: boolean;
  minRows?: number;
  maxRows?: number;
}

export function attachTextAreaSize(input: HTMLTextAreaElement, frame: HTMLElement) {
  const win = input.ownerDocument.defaultView!;
  let enabled = false;
  let min = 2;
  let max = Infinity;
  let width: number | undefined;
  let pending: number | undefined;

  function queue() {
    if (!enabled || pending !== undefined) return;
    pending = win.requestAnimationFrame(() => {
      pending = undefined;
      const style = win.getComputedStyle(input);
      const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.45;
      const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const borders = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      const scroll = input.scrollTop;
      input.style.height = '0px';
      const content = Math.max(min * line + padding, Math.min(max * line + padding, input.scrollHeight));
      input.style.height = Math.ceil(content + borders) + 'px';
      input.scrollTop = scroll;
    });
  }
  const observer = typeof win.ResizeObserver === 'function' ? new win.ResizeObserver(([entry]) => {
    if (entry.contentRect.width === width) return;
    width = entry.contentRect.width;
    queue();
  }) : undefined;

  function update(options: TextAreaSizeSettings, valueChanged: boolean) {
    const nextMin = options.minRows && Number.isFinite(options.minRows) ? Math.max(1, Math.trunc(options.minRows)) : 2;
    const nextMax = options.maxRows && Number.isFinite(options.maxRows) ? Math.max(nextMin, Math.trunc(options.maxRows)) : Infinity;
    const changed = enabled !== !!options.autosize || nextMin !== min || nextMax !== max;
    if (enabled !== !!options.autosize) {
      enabled = !!options.autosize;
      input.toggleAttribute('data-autosize', enabled);
      if (enabled) observer?.observe(frame);
      else {
        observer?.disconnect();
        width = undefined;
        if (pending !== undefined) win.cancelAnimationFrame(pending);
        pending = undefined;
        input.style.removeProperty('height');
      }
    }
    min = nextMin;
    max = nextMax;
    if (changed || valueChanged) queue();
  }

  return {
    update,
    queue,
    dispose() {
      observer?.disconnect();
      if (pending !== undefined) win.cancelAnimationFrame(pending);
    },
  };
}
