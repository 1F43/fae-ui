/** Manages pointer gestures and pointer movement for image cropper. */

import { createToolbarButton } from './actionButton';
import { mountElement } from './control';
import { ResetIcon } from './icons/actions';
import { createCheckMark } from './checkMark';
import { createNumberInput } from './numberInput';
import { renderIcon } from './renderIcon';

export interface CropRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ImageCropperSettings {
  src: string;
  alt: string;
  /** Coordinates are fractions of the source image. */
  value?: CropRegion;
  defaultValue?: CropRegion;
  title?: string;
  description?: string;
  resetLabel?: string;
  applyLabel?: string;
  applyDescription?: string;
  grid?: boolean;
  animate?: boolean;
  disabled?: boolean;
  className?: string;
  onChange?(region: CropRegion): void;
  onApply?(region: CropRegion): void;
}

const fullFrame = { x: 0, y: 0, width: 1, height: 1 };
const clamp = (v: number, min: number, max: number) => Number.isFinite(v) ? Math.max(min, Math.min(v, max)) : min;
const fields = { width: 'Width', height: 'Height', x: 'Left', y: 'Top' } as const;
const corners = ['nw', 'ne', 'sw', 'se'] as const;
type Corner = typeof corners[number];
type Size = Pick<CropRegion, 'width' | 'height'>;

export function cropRegionPixels(region: CropRegion, size: Size): CropRegion {
  const x = clamp(Math.round(region.x * size.width), 0, size.width - 1);
  const y = clamp(Math.round(region.y * size.height), 0, size.height - 1);
  return {
    x, y,
    width: clamp(Math.round(region.width * size.width), 1, size.width - x),
    height: clamp(Math.round(region.height * size.height), 1, size.height - y),
  };
}

function sameRegion(a: CropRegion, b: CropRegion) {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

interface Drag {
  id: number;
  corner?: Corner;
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  start: CropRegion;
}

function moveRegion(drag: Drag, size: Size, event: PointerEvent): CropRegion {
  const { start, corner } = drag;
  const dx = Math.round((event.clientX - drag.x) * drag.scaleX);
  const dy = Math.round((event.clientY - drag.y) * drag.scaleY);
  if (!corner) {
    return { ...start, x: clamp(start.x + dx, 0, size.width - start.width),
      y: clamp(start.y + dy, 0, size.height - start.height) };
  }
  const right = start.x + start.width;
  const bottom = start.y + start.height;
  const x = corner.endsWith('w') ? clamp(start.x + dx, 0, right - 1) : start.x;
  const y = corner.startsWith('n') ? clamp(start.y + dy, 0, bottom - 1) : start.y;
  const endX = corner.endsWith('e') ? clamp(right + dx, x + 1, size.width) : right;
  const endY = corner.startsWith('s') ? clamp(bottom + dy, y + 1, size.height) : bottom;
  return { x, y, width: endX - x, height: endY - y };
}

export function attachImageCropper(root: HTMLDivElement, initial: ImageCropperSettings) {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const events = new win.AbortController();
  const listen = { signal: events.signal };
  function node<K extends keyof HTMLElementTagNameMap>(tag: K, part: string) {
    const el = doc.createElement(tag);
    el.className = 'ui-image-cropper__' + part;
    return el;
  }
  const layout = node('div', 'layout');
  const stage = node('div', 'stage');
  const photo = node('div', 'photo');
  const media = node('div', 'media');
  const image = node('img', 'image');
  const mask = node('div', 'mask');
  const frame = node('div', 'frame');
  const grid = node('div', 'grid');
  const status = node('p', 'status');
  const controls = node('div', 'controls');
  const heading = node('div', 'heading');
  const title = node('strong', 'title');
  const description = node('p', 'description');
  const inputs = node('div', 'fields');
  const actions = node('div', 'actions');
  const applySlot = node('span', 'apply');
  const applyDescription = node('p', 'description');
  image.draggable = false;
  image.decoding = 'async';
  status.setAttribute('role', 'status');
  frame.setAttribute('aria-hidden', 'true');
  mask.setAttribute('aria-hidden', 'true');
  for (const line of ['column-one', 'column-two', 'row-one', 'row-two']) grid.append(node('span', line));
  frame.append(grid);
  for (const corner of corners) {
    const handle = node('span', 'corner');
    handle.dataset.corner = corner;
    frame.append(handle);
  }
  media.append(image, mask);
  photo.append(media, frame);
  stage.append(photo);
  heading.append(title, description);
  controls.append(heading, inputs, actions, applyDescription);
  layout.append(stage, controls);
  root.append(status, layout);

  let settings = initial;
  let local = initial.defaultValue ?? fullFrame;
  let size: Size | undefined;
  let pixels: CropRegion | undefined;
  let painted: CropRegion | undefined;
  let drag: Drag | undefined;
  let pending: PointerEvent | undefined;
  let paintRequest: number | undefined;
  const value = () => settings.value ?? local;

  function paint(region: CropRegion) {
    if (!size || (painted && sameRegion(region, painted))) return;
    painted = region;
    const { x, y, width, height } = region;
    photo.style.setProperty('--_crop-left', x / size.width * 100 + '%');
    photo.style.setProperty('--_crop-top', y / size.height * 100 + '%');
    photo.style.setProperty('--_crop-right', (x + width) / size.width * 100 + '%');
    photo.style.setProperty('--_crop-bottom', (y + height) / size.height * 100 + '%');
  }

  function commit(region: CropRegion) {
    if (!size || (pixels && sameRegion(region, pixels))) return;
    pixels = region;
    local = { x: region.x / size.width, y: region.y / size.height,
      width: region.width / size.width, height: region.height / size.height };
    paint(region);
    syncControls();
    settings.onChange?.(local);
  }

  function stopDrag() {
    const active = drag;
    drag = undefined;
    pending = undefined;
    if (paintRequest !== undefined) win.cancelAnimationFrame(paintRequest);
    paintRequest = undefined;
    photo.removeAttribute('data-dragging');
    if (active && photo.hasPointerCapture(active.id)) photo.releasePointerCapture(active.id);
  }

  function cancelDrag() {
    stopDrag();
    if (pixels) paint(pixels);
  }

  photo.addEventListener('pointerdown', event => {
    if (drag || settings.disabled || !event.isPrimary || event.button !== 0 || !pixels || !size) return;
    if (!(event.target instanceof win.Element) || !frame.contains(event.target)) return;
    const rect = photo.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    drag = {
      id: event.pointerId, corner: (event.target.closest<HTMLElement>('[data-corner]')?.dataset.corner as Corner | undefined),
      x: event.clientX, y: event.clientY, start: pixels,
      scaleX: size.width / rect.width, scaleY: size.height / rect.height,
    };
    photo.setPointerCapture(event.pointerId);
    photo.dataset.dragging = drag.corner ?? 'frame';
  }, listen);
  photo.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    pending = event;
    if (paintRequest === undefined) paintRequest = win.requestAnimationFrame(() => {
      paintRequest = undefined;
      if (drag && size && pending) paint(moveRegion(drag, size, pending));
      pending = undefined;
    });
  }, listen);
  photo.addEventListener('pointerup', event => {
    if (!drag || !size || event.pointerId !== drag.id) return;
    const next = moveRegion(drag, size, event);
    stopDrag();
    paint(next);
    commit(next);
  }, listen);
  for (const type of ['pointercancel', 'lostpointercapture'] as const) {
    photo.addEventListener(type, event => { if (event.pointerId === drag?.id) cancelDrag(); }, listen);
  }

  function fieldSettings(key: keyof CropRegion) {
    const box = pixels ?? fullFrame;
    const bounds = size ?? fullFrame;
    const max = {
      width: bounds.width - box.x, height: bounds.height - box.y,
      x: bounds.width - box.width, y: bounds.height - box.height,
    }[key];
    const min = key === 'width' || key === 'height' ? 1 : 0;
    return {
      ariaLabel: 'Crop ' + fields[key].toLowerCase(), unit: 'px', step: 1, min, max,
      value: box[key], disabled: settings.disabled,
      onChange: (next: number) => { if (pixels) commit({ ...pixels, [key]: clamp(Math.round(next), min, max) }); },
    };
  }
  const editors = (Object.keys(fields) as (keyof CropRegion)[]).map(key => {
    const field = node('div', 'field');
    const label = node('span', 'label');
    label.textContent = fields[key];
    field.append(label);
    inputs.append(field);
    return { key, editor: createNumberInput(field, fieldSettings(key)) };
  });

  function actionContent(glyph: Element) {
    const wrapper = node('span', 'action-content');
    glyph.removeAttribute('style');
    glyph.setAttribute('aria-hidden', 'true');
    const label = doc.createTextNode('');
    wrapper.append(glyph, label);
    return { wrapper, label };
  }
  const resetContent = actionContent(renderIcon(doc, ResetIcon({})));
  const applyContent = actionContent(createCheckMark(doc));
  const reset = createToolbarButton(actions, { content: resetContent.wrapper });
  actions.append(applySlot);
  const apply = createToolbarButton(applySlot, { content: applyContent.wrapper });
  function syncControls() {
    for (const { key, editor } of editors) editor.update(fieldSettings(key));
    resetContent.label.data = settings.resetLabel ?? 'Reset frame';
    applyContent.label.data = settings.applyLabel ?? 'Apply crop';
    applySlot.hidden = !settings.onApply;
    applyDescription.textContent = settings.applyDescription ?? '';
    applyDescription.hidden = applySlot.hidden || !settings.applyDescription;
    reset.update({ content: resetContent.wrapper, disabled: settings.disabled || !pixels || !size ||
      sameRegion(pixels, { x: 0, y: 0, ...size }), onClick: () => {
        if (size) commit({ x: 0, y: 0, ...size });
      } });
    apply.update({ content: applyContent.wrapper, disabled: settings.disabled, onClick: () => {
      if (pixels && size) settings.onApply?.({ x: pixels.x / size.width, y: pixels.y / size.height,
        width: pixels.width / size.width, height: pixels.height / size.height });
    } });
  }

  function syncRegion() {
    if (!size) return;
    pixels = cropRegionPixels(value(), size);
    paint(pixels);
    syncControls();
  }
  image.addEventListener('load', () => {
    size = { width: image.naturalWidth, height: image.naturalHeight };
    photo.style.setProperty('--_crop-aspect', String(size.width / size.height));
    status.hidden = true;
    layout.hidden = false;
    syncRegion();
  }, listen);
  image.addEventListener('error', () => { status.textContent = 'Image preview unavailable.'; }, listen);

  function update(next: ImageCropperSettings) {
    const changedSource = image.getAttribute('src') !== next.src;
    if (drag && (changedSource || next.disabled || (next.value && !sameRegion(next.value, value())))) cancelDrag();
    settings = next;
    root.className = ['ui-image-cropper', next.className].filter(Boolean).join(' ');
    root.toggleAttribute('data-disabled', !!next.disabled);
    root.toggleAttribute('data-static', next.animate === false);
    grid.hidden = next.grid === false;
    title.textContent = next.title ?? 'Crop frame';
    description.textContent = next.description ?? 'Drag a corner to resize the frame, or drag inside to move it.';
    title.hidden = !title.textContent;
    description.hidden = !description.textContent;
    heading.hidden = title.hidden && description.hidden;
    image.alt = next.alt;
    if (changedSource) {
      local = next.defaultValue ?? fullFrame;
      size = pixels = painted = undefined;
      layout.hidden = true;
      status.hidden = false;
      status.textContent = 'Loading crop preview…';
      image.src = next.src;
    } else if (!drag) syncRegion();
  }
  update(initial);
  return {
    update,
    dispose() {
      stopDrag();
      events.abort();
      for (const { editor } of editors) editor.dispose();
      reset.dispose();
      apply.dispose();
      status.remove();
      layout.remove();
    },
  };
}

export function createImageCropper(host: HTMLElement, settings: ImageCropperSettings) {
  return mountElement(host, 'div', attachImageCropper, settings);
}
