/** Manages visibility for image viewer. */

import type { ImagePreviewSettings, ImageSource } from './image';
import { attachTooltip } from './tooltip';
import { bindImageSource } from './imageSource';
import { shape, type IconTree } from './iconTree';
import { renderIcon } from './renderIcon';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './icons/navigation';
import { ResetIcon } from './icons/actions';
import { ImportIcon } from './icons/documents';

function symbol(path: string) {
  return shape('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7,
    strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, shape('path', { d: path }));
}

export function createImageViewer(panel: HTMLElement, changeIndex: (step: number) => void, close: () => void) {
  const doc = panel.ownerDocument;
  const stage = doc.createElement('div');
  const image = doc.createElement('img');
  const status = doc.createElement('span');
  const footer = doc.createElement('div');
  const caption = doc.createElement('span');
  const toolbar = doc.createElement('div');
  const extra = doc.createElement('span');
  const download = doc.createElement('a');
  download.className = 'ui-image-preview__action';
  download.target = '_blank';
  download.rel = 'noopener';
  download.append(renderIcon(doc, ImportIcon({ size: 'var(--icon-size)' })));
  const count = doc.createElement('span');
  stage.className = 'ui-image-preview__stage';
  footer.className = 'ui-image-preview__footer';
  toolbar.className = 'ui-image-preview__toolbar';
  toolbar.setAttribute('role', 'group');
  count.className = 'ui-image-preview__count';
  count.setAttribute('aria-live', 'polite');
  caption.className = 'ui-image-preview__caption';
  image.draggable = false;
  stage.append(image, status);
  footer.append(caption, toolbar);
  const load = bindImageSource(image, status);
  const controls = new Map<HTMLButtonElement, string>();
  function button(name: string, icon: IconTree, run: () => void) {
    const el = doc.createElement('button');
    el.className = 'ui-image-preview__action';
    el.type = 'button';
    el.append(renderIcon(doc, icon));
    el.onclick = run;
    controls.set(el, name);
    return el;
  }
  let zoom = 1, angle = 0, flipX = 1, flipY = 1, x = 0, y = 0;
  let min = 1, max = 50, step = 1.5;
  let config: ImagePreviewSettings | undefined;
  let lastTransform = '';
  let current: string | undefined, currentIndex = -1;
  let lastItem: ImageSource | undefined, mountToolbar: ImagePreviewSettings['mountToolbar'];
  let cleanup: void | (() => void);
  let mountPreview: ImagePreviewSettings['mountPreview'], stopPreview: void | (() => void);
  const points = new Map<number, { x: number; y: number }>();
  const previous = button('Previous image', ChevronLeftIcon({}), () => changeIndex(-1));
  const next = button('Next image', ChevronRightIcon({}), () => changeIndex(1));
  const closeButton = button('Close', CloseIcon({}), close);
  const horizontal = button('Flip horizontally', symbol('M12 3v18M2 17h6V7zM22 17h-6V7z'), () => { flipX *= -1; paint(); });
  const vertical = button('Flip vertically', symbol('M3 12h18M7 2v6h10zM7 22v-6h10z'), () => { flipY *= -1; paint(); });
  const left = button('Rotate left', symbol('M4 9V4m0 5h5M4 9a8 8 0 1 1 0 7'), () => rotate(-90));
  const right = button('Rotate right', symbol('M20 9V4m0 5h-5m5 0a8 8 0 1 0 0 7'), () => rotate(90));
  const zoomOut = button('Zoom out', symbol('M19 19l-4-4M16.5 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0M7 10h6'), () => scale(zoom / step));
  const zoomIn = button('Zoom in', symbol('M19 19l-4-4M16.5 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0M7 10h6m-3-3v6'), () => scale(zoom * step));
  const fit = button('Fit', ResetIcon({}), reset);
  closeButton.classList.add('ui-image-preview__close');
  previous.classList.add('ui-image-preview__previous');
  next.classList.add('ui-image-preview__next');
  const tooltips = [...controls.keys(), download]
    .filter(control => control !== closeButton)
    .map(control => attachTooltip(control, () => control.getAttribute('aria-label') ?? undefined));
  const defaults = [vertical, horizontal, left, right, zoomOut, zoomIn, fit];
  const actions = { close, previous: () => previous.click(), next: () => next.click(), zoomIn: () => zoomIn.click(),
    zoomOut: () => zoomOut.click(), rotateLeft: () => left.click(), rotateRight: () => right.click(),
    flipHorizontal: () => horizontal.click(), flipVertical: () => vertical.click(), reset };
  toolbar.append(...defaults, download, extra);
  panel.append(stage, previous, next, closeButton, count, footer);

  function paint() {
    const turned = Math.abs(angle % 180) === 90;
    const limitX = Math.max(0, ((turned ? image.offsetHeight : image.offsetWidth) * zoom - stage.clientWidth) / 2);
    const limitY = Math.max(0, ((turned ? image.offsetWidth : image.offsetHeight) * zoom - stage.clientHeight) / 2);
    x = Math.max(-limitX, Math.min(limitX, x));
    y = Math.max(-limitY, Math.min(limitY, y));
    const transform = `translate(${x}px, ${y}px) scale(${zoom * flipX}, ${zoom * flipY}) rotate(${angle}deg)`;
    if (lastTransform !== transform) {
      image.style.transform = lastTransform = transform;
      config?.onTransform?.({ x, y, scale: zoom, rotate: angle, flipX: flipX < 0, flipY: flipY < 0 });
    }
    const focused = doc.activeElement;
    zoomOut.disabled = zoom <= min;
    zoomIn.disabled = zoom >= max;
    fit.disabled = zoom === 1 && !angle && flipX === 1 && flipY === 1 && !x && !y;
    if (focused === zoomIn && zoomIn.disabled) zoomOut.focus();
    if ((focused === zoomOut && zoomOut.disabled) || (focused === fit && fit.disabled)) zoomIn.focus();
    stage.toggleAttribute('data-pan', config?.movable !== false && (limitX > 0 || limitY > 0));
    horizontal.setAttribute('aria-pressed', String(flipX < 0));
    vertical.setAttribute('aria-pressed', String(flipY < 0));
  }
  function rotate(degrees: number) { angle = (angle + degrees) % 360; paint(); }
  function reset() {
    zoom = flipX = flipY = 1;
    angle = x = y = 0;
    points.clear();
    paint();
  }
  function scale(value: number, clientX?: number, clientY?: number) {
    const nextZoom = Math.max(min, Math.min(max, value));
    if (clientX !== undefined && clientY !== undefined) {
      const rect = stage.getBoundingClientRect();
      const dx = clientX - rect.left - rect.width / 2, dy = clientY - rect.top - rect.height / 2;
      x = dx - (dx - x) * nextZoom / zoom;
      y = dy - (dy - y) * nextZoom / zoom;
    }
    zoom = nextZoom;
    paint();
  }
  panel.onclick = event => {
    if ((event.target === panel || event.target === stage) &&
      !(typeof config?.mask === 'object' && config.mask.closable === false)) close();
  };
  image.ondblclick = event => scale(zoom === 1 ? step * step : 1, event.clientX, event.clientY);
  stage.addEventListener('wheel', event => {
    if (config?.wheel === false) return;
    event.preventDefault();
    if (event.deltaY) scale(zoom * Math.pow(step, -Math.sign(event.deltaY) / 2), event.clientX, event.clientY);
  }, { passive: false });
  image.onpointerdown = event => {
    if (event.button !== 0 || points.size >= 2) return;
    points.set(event.pointerId, { x: event.clientX, y: event.clientY });
    image.setPointerCapture(event.pointerId);
  };
  image.onpointermove = event => {
    const point = points.get(event.pointerId);
    if (!point) return;
    const other = [...points.values()].find(value => value !== point);
    if (other) {
      const before = Math.hypot(other.x - point.x, other.y - point.y);
      const after = Math.hypot(other.x - event.clientX, other.y - event.clientY);
      if (before && after) scale(zoom * after / before, (event.clientX + other.x) / 2, (event.clientY + other.y) / 2);
    } else if (config?.movable !== false) {
      x += event.clientX - point.x;
      y += event.clientY - point.y;
      paint();
    }
    point.x = event.clientX;
    point.y = event.clientY;
  };
  image.onlostpointercapture = event => { points.delete(event.pointerId); };
  panel.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === '+' || event.key === '=') scale(zoom * step);
    else if (event.key === '-') scale(zoom / step);
    else if (event.key === 'ArrowLeft') changeIndex(-1);
    else if (event.key === 'ArrowRight') changeIndex(1);
    else return;
    event.preventDefault();
  };
  const Observer = doc.defaultView?.ResizeObserver;
  const resize = Observer && new Observer(paint);
  resize?.observe(stage);
  return {
    closeButton, reset,
    update(item: ImageSource, index: number, total: number, options: ImagePreviewSettings | undefined, t: (key: string) => string) {
      const focused = doc.activeElement;
      config = options;
      min = Math.min(1, options?.minScale && options.minScale > 0 ? options.minScale : 1);
      max = Math.max(1, options?.maxScale ?? 50);
      step = 1 + (options?.scaleStep && options.scaleStep > 0 ? options.scaleStep : .5);
      const source = item.previewSrc ?? item.src;
      if (source !== current || index !== currentIndex) reset();
      else scale(zoom);
      current = source;
      currentIndex = index;
      load(source, item.alt, item.fallbackSrc ?? (item.previewSrc ? item.src : undefined));
      caption.textContent = item.caption ?? '';
      caption.hidden = !item.caption;
      status.textContent = t('Image unavailable');
      panel.toggleAttribute('data-gallery', total > 1);
      previous.hidden = next.hidden = count.hidden = total < 2;
      previous.disabled = index === 0;
      next.disabled = index === total - 1;
      if ((focused === previous || focused === next) && total < 2) closeButton.focus();
      else if (focused === previous && previous.disabled) next.focus();
      else if (focused === next && next.disabled) previous.focus();
      count.textContent = options?.formatCount?.(index + 1, total) ?? `${index + 1} / ${total}`;
      toolbar.hidden = options?.toolbar === false;
      for (const control of defaults) control.hidden = options?.toolbar === 'custom';
      download.removeAttribute('href');
      if (options?.download) {
        const url = URL.canParse(source, doc.baseURI) ? new URL(source, doc.baseURI) : undefined;
        if (url && (/^(https?:|blob:)$/.test(url.protocol) || /^data:image\//i.test(url.href) ||
          (url.protocol === 'file:' && doc.location?.protocol === 'file:'))) download.href = url.href;
        download.download = typeof options.download === 'string' ? options.download : '';
        download.setAttribute('aria-label', t('Download image'));
      }
      download.hidden = !download.hasAttribute('href') || options?.toolbar === 'custom';
      toolbar.setAttribute('aria-label', t('Image tools'));
      for (const [control, key] of controls) {
        control.setAttribute('aria-label', t(key));
      }
      if (mountPreview !== options?.mountPreview || lastItem !== item) {
        stopPreview?.();
        stage.replaceChildren(image, status);
        mountPreview = options?.mountPreview;
        stopPreview = mountPreview?.(stage, image, item);
      }
      if (mountToolbar !== options?.mountToolbar || lastItem !== item) {
        cleanup?.();
        extra.replaceChildren();
        mountToolbar = options?.mountToolbar;
        cleanup = mountToolbar?.(extra, item, actions);
      }
      lastItem = item;
    },
    dispose() {
      panel.onclick = panel.onkeydown = null;
      for (const tooltip of tooltips) tooltip.dispose();
      cleanup?.();
      stopPreview?.();
      resize?.disconnect();
      points.clear();
      panel.replaceChildren();
    },
  };
}

