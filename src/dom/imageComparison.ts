/** Manages value changes and visibility for image comparison. */

import { readMotionScale } from '@fae-suite/core/motion';
import { createTranslator, type Translator } from '../localization/locale';
import { mountElement } from './control';
import type { ImageSource } from './image';
import { bindImageSource } from './imageSource';
import { ChevronLeftIcon, ChevronRightIcon } from './icons/navigation';
import { renderIcon } from './renderIcon';
import { setSurfaceElevation, type SurfaceElevation } from './surfaceElevation';

export interface ImageComparisonSource extends Pick<ImageSource, 'src' | 'alt' | 'fallbackSrc'> {
  srcSet?: string;
  sizes?: string;
}

export interface ImageComparisonSettings {
  before: ImageComparisonSource;
  after: ImageComparisonSource;
  value?: number;
  defaultValue?: number;
  step?: number;
  orientation?: 'horizontal' | 'vertical';
  interaction?: 'drag' | 'handle' | 'hover';
  beforeLabel?: string | false;
  afterLabel?: string | false;
  ariaLabel?: string;
  formatValue?(value: number): string;
  aspectRatio?: string;
  fit?: 'cover' | 'contain' | 'fill';
  loading?: HTMLImageElement['loading'];
  animate?: boolean;
  animateOnMount?: boolean;
  framed?: boolean;
  disabled?: boolean;
  elevation?: SurfaceElevation;
  className?: string;
  onChange?(value: number): void;
  onChangeEnd?(value: number): void;
  t?: Translator;
}

const english = createTranslator();
const clamp = (value: number) => Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 50;

export function attachImageComparison(root: HTMLDivElement, initial: ImageComparisonSettings) {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const events = new win.AbortController();
  const listen = { signal: events.signal };
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, part: string) => {
    const node = doc.createElement(tag);
    node.className = 'ui-image-comparison__' + part;
    return node;
  };
  const stage = make('div', 'stage');
  const media = make('div', 'media');
  const divider = make('span', 'divider');
  const handle = make('span', 'handle');
  const input = make('input', 'input');
  input.type = 'range';
  input.min = '0';
  input.max = '100';
  input.step = 'any';
  const icon = make('span', 'icon');
  for (const chevron of [ChevronLeftIcon, ChevronRightIcon]) {
    const glyph = renderIcon(doc, chevron({}));
    glyph.removeAttribute('style');
    icon.append(glyph);
  }
  handle.append(icon);
  handle.setAttribute('aria-hidden', 'true');
  divider.setAttribute('aria-hidden', 'true');
  let settings = initial;
  let local = clamp(initial.defaultValue ?? 50);
  let painted = -1;
  let pointer: number | undefined;
  let pressedAt: { x: number; y: number; onHandle: boolean } | undefined;
  let frame: number | undefined;
  let grabOffset = 0;
  let proposal: number | undefined;
  let committed: number | undefined;
  let sample: PointerEvent | undefined;
  let introPending = initial.animate !== false && initial.animateOnMount !== false && !initial.disabled;
  const value = () => clamp(settings.value ?? local);

  function pane(side: 'before' | 'after') {
    const layer = make('div', 'pane');
    layer.dataset.side = side;
    const image = make('img', 'image');
    image.draggable = false;
    image.decoding = 'async';
    const status = make('span', 'status');
    const label = make('span', 'label');
    label.setAttribute('aria-hidden', 'true');
    layer.append(image, status, label);
    media.append(layer);
    const load = bindImageSource(image, status);
    image.addEventListener('load', startIntro, listen);
    image.addEventListener('error', startIntro, listen);
    return {
      ready: () => (image.complete && image.naturalWidth > 0) || !status.hidden,
      update(source: ImageComparisonSource, title: string | false, t: Translator) {
        const loading = settings.loading ?? 'eager';
        if (image.loading !== loading) image.loading = loading;
        status.textContent = t('Image unavailable');
        label.textContent = title || '';
        label.hidden = !title;
        load(source.src, source.alt, source.fallbackSrc, source);
      },
      dispose() { image.onload = image.onerror = null; },
    };
  }

  const before = pane('before');
  const after = pane('after');
  stage.append(media, divider, handle, input);
  root.append(stage);

  function stopIntro() {
    introPending = false;
    stage.removeAttribute('data-intro');
  }

  function startIntro() {
    if (!introPending || !before.ready() || !after.ready()) return;
    introPending = false;
    if (!readMotionScale(stage)) return;
    stage.style.setProperty('--_comparison-intro-start', value() < 50 ? '90%' : '10%');
    stage.setAttribute('data-intro', '');
  }

  function finishIntro(event: AnimationEvent) {
    if (event.animationName === 'ui-image-comparison-reveal') stopIntro();
  }
  stage.addEventListener('animationend', finishIntro, listen);
  stage.addEventListener('animationcancel', finishIntro, listen);
  input.addEventListener('focus', stopIntro, listen);

  function paint(force = false) {
    const next = value();
    input.valueAsNumber = next;
    if (painted !== next) {
      stage.style.setProperty('--_comparison-position', next + '%');
      stage.toggleAttribute('data-before-empty', next === 0);
      stage.toggleAttribute('data-after-empty', next === 100);
      painted = next;
    } else if (!force) return;
    const t = settings.t ?? english;
    input.setAttribute('aria-valuetext', settings.formatValue?.(next) ?? t('{beforeLabel}: {before}%, {afterLabel}: {after}%', {
      beforeLabel: settings.beforeLabel || t('Before'), afterLabel: settings.afterLabel || t('After'),
      before: next, after: Number((100 - next).toFixed(6)),
    }));
  }

  function change(next: number) {
    if (settings.disabled) return false;
    if (next === value()) { paint(); return false; }
    if (settings.value === undefined) local = next;
    paint();
    settings.onChange?.(next);
    return true;
  }

  function direction() {
    return settings.orientation === 'vertical' ? 'vertical'
      : win.getComputedStyle(stage).direction === 'rtl' ? 'rtl' : 'ltr';
  }

  function pointerValue(event: PointerEvent) {
    const rect = stage.getBoundingClientRect();
    const axis = direction();
    const span = axis === 'vertical' ? rect.height : rect.width;
    if (!span) return value();
    const offset = axis === 'vertical' ? event.clientY - rect.top
      : axis === 'rtl' ? rect.right - event.clientX : event.clientX - rect.left;
    return offset / span * 100;
  }

  function move(event: PointerEvent) {
    const position = clamp(pointerValue(event));
    // Release the grab offset near the edges so either arrow can reach the full range.
    const offset = Math.max(-position, Math.min(100 - position, grabOffset));
    const next = clamp(Math.round(position - offset));
    if (next === proposal) return;
    proposal = next;
    const changed = change(next);
    if ((changed || committed !== undefined) && !events.signal.aborted) committed = next;
  }

  function flush() {
    if (frame !== undefined) win.cancelAnimationFrame(frame);
    frame = undefined;
    const event = sample;
    sample = undefined;
    if (event) move(event);
  }

  function stop(commit: boolean) {
    if (frame !== undefined) win.cancelAnimationFrame(frame);
    frame = undefined;
    sample = undefined;
    const active = pointer;
    pointer = undefined;
    pressedAt = undefined;
    if (active !== undefined && stage.hasPointerCapture?.(active)) stage.releasePointerCapture(active);
    stage.removeAttribute('data-pressed');
    stage.removeAttribute('data-dragging');
    const last = committed;
    proposal = committed = undefined;
    grabOffset = 0;
    if (commit && last !== undefined) settings.onChangeEnd?.(last);
  }

  stage.addEventListener('pointerdown', event => {
    if (settings.disabled || pointer !== undefined || !event.isPrimary || event.button !== 0) return;
    const onHandle = handle.contains(event.target as Node);
    if (settings.interaction === 'handle' && !onHandle) return;
    input.focus({ preventScroll: true });
    pointer = event.pointerId;
    stage.setPointerCapture(pointer);
    pressedAt = { x: event.clientX, y: event.clientY, onHandle };
    stage.setAttribute('data-pressed', '');
    if (onHandle) grabOffset = pointerValue(event) - value();
  }, listen);
  stage.addEventListener('pointermove', event => {
    if (settings.disabled || (pointer !== event.pointerId &&
      (pointer !== undefined || settings.interaction !== 'hover' || event.pointerType !== 'mouse'))) return;
    if (pressedAt && !stage.hasAttribute('data-dragging') &&
      Math.hypot(event.clientX - pressedAt.x, event.clientY - pressedAt.y) < 4) return;
    stopIntro();
    stage.setAttribute('data-dragging', '');
    sample = event;
    frame ??= win.requestAnimationFrame(flush);
  }, listen);
  stage.addEventListener('pointerup', event => {
    if (pointer !== event.pointerId) return;
    if (stage.hasAttribute('data-dragging') || !pressedAt?.onHandle) {
      sample = event;
      flush();
    }
    stop(true);
  }, listen);
  stage.addEventListener('pointerleave', () => {
    if (pointer !== undefined || settings.interaction !== 'hover') return;
    flush();
    stop(true);
  }, listen);
  function cancel(event: PointerEvent) {
    if (pointer === event.pointerId) stop(false);
  }
  stage.addEventListener('pointercancel', cancel, listen);
  stage.addEventListener('lostpointercapture', cancel, listen);
  input.addEventListener('keydown', event => {
    const axis = direction();
    const configuredStep = settings.step ?? 1;
    const step = Number.isFinite(configuredStep) && configuredStep > 0 ? Math.min(configuredStep, 100) : 1;
    const amount = step * (event.shiftKey || event.key.startsWith('Page') ? 10 : 1);
    let next: number;
    switch (event.key) {
      case 'Home': next = 0; break;
      case 'End': next = 100; break;
      case 'ArrowLeft': next = value() + (axis === 'rtl' ? amount : -amount); break;
      case 'ArrowRight': next = value() + (axis === 'rtl' ? -amount : amount); break;
      case 'ArrowUp': next = value() + (axis === 'vertical' ? -amount : amount); break;
      case 'ArrowDown': next = value() + (axis === 'vertical' ? amount : -amount); break;
      case 'PageUp': next = value() + amount; break;
      case 'PageDown': next = value() - amount; break;
      default: return;
    }
    event.preventDefault();
    next = clamp(Number(next.toFixed(6)));
    if (change(next)) settings.onChangeEnd?.(next);
  }, listen);
  input.addEventListener('input', () => {
    const next = clamp(input.valueAsNumber);
    if (change(next)) settings.onChangeEnd?.(next);
  }, listen);

  function update(next: ImageComparisonSettings) {
    if (next.animate === false || next.animateOnMount === false || next.disabled || next.value !== settings.value) stopIntro();
    if (next.disabled || settings.orientation !== next.orientation || settings.interaction !== next.interaction) stop(false);
    if (settings.value !== undefined && next.value === undefined) local = value();
    settings = next;
    const t = next.t ?? english;
    const orientation = next.orientation ?? 'horizontal';
    root.className = ['ui-image-comparison', next.className].filter(Boolean).join(' ');
    setSurfaceElevation(root, next.elevation ?? 'floating');
    root.toggleAttribute('data-framed', next.framed !== false);
    stage.dataset.orientation = orientation;
    stage.dataset.interaction = next.interaction ?? 'drag';
    stage.toggleAttribute('data-disabled', !!next.disabled);
    stage.toggleAttribute('data-animate', next.animate !== false);
    stage.style.setProperty('--_comparison-ratio', next.aspectRatio ?? '');
    stage.style.setProperty('--_comparison-fit', next.fit ?? '');
    input.disabled = !!next.disabled;
    input.setAttribute('aria-label', next.ariaLabel ?? t('Compare images'));
    input.setAttribute('aria-orientation', orientation);
    before.update(next.before, next.beforeLabel ?? t('Before'), t);
    after.update(next.after, next.afterLabel ?? t('After'), t);
    paint(true);
  }

  update(initial);
  startIntro();
  return { update, dispose() {
    events.abort();
    stop(false);
    before.dispose();
    after.dispose();
    stage.remove();
  } };
}

export function createImageComparison(host: HTMLElement, settings: ImageComparisonSettings) {
  return mountElement(host, 'div', attachImageComparison, settings);
}
