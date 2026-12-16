/** Manages scroll updates for color picker. */

import { createDomId, themePixels } from '@fae-suite/core';
import { defaultSwatches } from '../theme/colorPalette';
import { createCheckMark } from './checkMark';
import { attachScrollArea } from './scrollArea';
import { attachTooltip } from './tooltip';
import { attachValidationTooltip } from './validationTooltip';
import { createSlider } from './sliders';
import { mountDropdown, positionDropdown } from './dropdownPosition';
import { createTranslator, type Translator } from '../localization/locale';
import {
  clamp,
  colorAlpha,
  hexToHsv,
  hsvToHex,
  formatColorInput,
  normalizeColorInput,
  resolveColor,
  withColorAlpha,
  type HsvColor,
  type ColorInputFormat,
} from './colorPickerColor';
import { transientBackdropLayer, transientOverlayLayer } from './overlayLayers';
import { mountElement } from './control';

export interface ColorPopoverSettings {
  value: string;
  onChange(value: string): void;
  onClose(restoreFocus?: boolean): void;
  onApply?(value: string): void;
  anchor: HTMLElement | { x: number; y: number };
  footer?: Node;
  ariaLabel?: string;
  disabled?: boolean;
  format?: ColorInputFormat;
  allowAlpha?: boolean;
  t?: Translator;
}
export interface ColorPickerSettings extends Omit<ColorPopoverSettings, 'anchor' | 'onClose' | 'footer'> {
  onOpenChange?(open: boolean): void;
  createTriggerContent?(doc: Document): Node;
  title?: string;
  width?: number;
  height?: number;
  size?: number;
}

const english = createTranslator();
const inputLabels: Record<ColorInputFormat, string> = {
  hex: 'Hex color', rgb: 'RGB color', hsl: 'HSL color', hsv: 'HSV color',
};
const inputErrors: Record<ColorInputFormat, string> = {
  hex: 'Enter a valid hex color.',
  rgb: 'Enter a valid RGB color.',
  hsl: 'Enter a valid HSL color.',
  hsv: 'Enter a valid HSV color.',
};

export function createColorPickerPopover(host: HTMLElement, initial: ColorPopoverSettings) {
  const doc = host.ownerDocument,
    win = doc.defaultView!;
  function div(name: string) {
    const el = doc.createElement('div');
    el.className = name;
    return el;
  }
  const popup = div('app-color-picker-popover'),
    backdrop = div('app-color-picker-backdrop');
  const viewport = div('app-color-picker-content app-color-picker-scroll');
  const slider = div('app-color-picker-saturation'),
    cursor = doc.createElement('span');
  const hue = doc.createElement('input'),
    hex = doc.createElement('input');
  const palette = div('app-color-picker-palette'),
    fields = div('app-color-picker-fields');
  const opacity = div('app-color-picker-opacity');
  const apply = doc.createElement('button');
  popup.id = createDomId('ui-color-picker');
  popup.setAttribute('role', 'dialog');
  slider.setAttribute('role', 'slider');
  cursor.setAttribute('aria-hidden', 'true');
  slider.append(cursor);
  hue.type = 'range';
  hue.min = '0';
  hue.max = '359';
  hue.className = 'app-color-picker-hue';
  hex.type = 'text';
  hex.className = 'ui-field-input app-color-picker-value-input';
  hex.spellcheck = false;
  const validation = attachValidationTooltip(hex);
  apply.type = 'button';
  apply.className = 'panel-button app-color-picker-apply';
  fields.append(hex, apply);
  viewport.append(slider, hue, opacity, palette, fields);
  popup.append(viewport);
  popup.style.zIndex = transientOverlayLayer;
  backdrop.style.zIndex = transientBackdropLayer;
  let options = initial;
  let selectedColor = resolveColor(initial.value, initial.allowAlpha, host);
  let hsv = hexToHsv(selectedColor);
  let footer: Node | undefined, owner: HTMLElement | undefined;
  let dropdown: ReturnType<typeof mountDropdown> | undefined;
  let pointer: number | undefined, bounds: DOMRect | undefined;
  const opacitySettings = {
    label: (initial.t ?? english)('Opacity'),
    min: 0,
    max: 100,
    value: Math.round(colorAlpha(selectedColor) * 100),
    disabled: initial.disabled,
    onChange(value: number) {
      select(withColorAlpha(selectedColor, value / 100), hsv);
    },
  };
  const opacitySlider = createSlider(opacity, opacitySettings);
  hex.value = formatColorInput(selectedColor, initial.format);
  function position() {
    const anchor = options.anchor;
    const rect =
      'getBoundingClientRect' in anchor
        ? anchor.getBoundingClientRect()
        : new win.DOMRect(anchor.x, anchor.y, 0, 0);
    const style = win.getComputedStyle(popup);
    const width = themePixels(style, '--color-picker-width', 232);
    positionDropdown(popup, rect, style, {
      width,
      estimatedHeight: viewport.scrollHeight ? viewport.scrollHeight + 2 : 314,
      topOffset: themePixels(style, '--ui-popup-gap', 6),
    });
  }
  function paint() {
    const t = options.t ?? english;
    slider.style.background =
      'linear-gradient(to top,var(--shadow-color),transparent), linear-gradient(to right,var(--highlight-color),hsl(' + hsv.h + ' 100% 50%))';
    cursor.style.left = hsv.s * 100 + '%';
    cursor.style.top = (1 - hsv.v) * 100 + '%';
    slider.setAttribute(
      'aria-valuetext',
      t('{saturation}% saturation, {brightness}% brightness', {
        saturation: Math.round(hsv.s * 100),
        brightness: Math.round(hsv.v * 100),
      }),
    );
    hue.value = String(Math.round(hsv.h));
    if (options.allowAlpha) {
      opacity.style.setProperty('--color-picker-opaque', selectedColor.slice(0, 7));
      const value = Math.round(colorAlpha(selectedColor) * 100);
      if (opacitySettings.value !== value) {
        opacitySettings.value = value;
        opacitySlider.update(opacitySettings);
      }
    }
  }
  function select(value: string, next = hexToHsv(value)) {
    if (options.disabled) return;
    hex.setCustomValidity('');
    validation.update();
    hex.value = formatColorInput(value, options.format);
    hsv = next;
    selectedColor = value;
    paint();
    options.onChange(value);
  }
  function commit(next: HsvColor) {
    const color = { h: (next.h + 360) % 360, s: clamp(next.s), v: clamp(next.v) };
    select(withColorAlpha(hsvToHex(color), colorAlpha(selectedColor)), color);
  }
  function applyDraft(reportInvalid = false) {
    if (options.disabled) return;
    const next = normalizeColorInput(hex.value, options.format, options.allowAlpha);
    if (!next) {
      hex.setCustomValidity((options.t ?? english)(inputErrors[options.format ?? 'hex']));
      if (reportInvalid) hex.reportValidity();
      return;
    }
    select(next);
    return next;
  }
  function applyColor() {
    const next = applyDraft(true);
    if (next) options.onApply?.(next);
  }
  apply.onmousedown = (event) => event.preventDefault();
  apply.onclick = applyColor;
  hex.onkeydown = (event) => {
    if (!event.isComposing && !event.defaultPrevented && event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      applyColor();
    }
  };
  hex.onblur = () => applyDraft();
  hex.oninput = () => hex.setCustomValidity('');
  hue.oninput = () => commit({ ...hsv, h: Number(hue.value) });
  hue.onchange = () => {
    if (Math.round(hsv.h) !== Number(hue.value)) commit({ ...hsv, h: Number(hue.value) });
  };
  const swatches = defaultSwatches.map((color, index) =>
    resolveColor('var(--color-picker-swatch-' + (index + 1) + ', ' + color + ')', false, host));
  const swatchTips = swatches.map(color => {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'app-color-picker-swatch';
    button.append(createCheckMark(doc));
    button.style.setProperty('--color-picker-value', color);
    button.style.background = color;
    button.onclick = () => select(withColorAlpha(color, colorAlpha(selectedColor)));
    palette.append(button);
    return attachTooltip(button, () => (button.disabled ? undefined : button.getAttribute('aria-label') ?? color));
  });
  function release() {
    const id = pointer;
    pointer = undefined;
    bounds = undefined;
    if (id !== undefined && slider.hasPointerCapture?.(id)) slider.releasePointerCapture(id);
  }
  function move(event: PointerEvent) {
    if (pointer === undefined || pointer !== event.pointerId || options.disabled) return;
    bounds ??= slider.getBoundingClientRect();
    if (bounds.width && bounds.height)
      commit({
        ...hsv,
        s: (event.clientX - bounds.left) / bounds.width,
        v: 1 - (event.clientY - bounds.top) / bounds.height,
      });
  }
  slider.onpointerdown = (event) => {
    if (options.disabled) return;
    release();
    pointer = event.pointerId;
    slider.setPointerCapture?.(pointer);
    move(event);
  };
  slider.onpointermove = move;
  slider.onpointerup = slider.onpointercancel = slider.onlostpointercapture = release;
  slider.onkeydown = (event) => {
    if (options.disabled) return;
    const step = event.shiftKey ? 0.1 : 0.02;
    switch (event.key) {
      case 'ArrowLeft':
        commit({ ...hsv, s: hsv.s - step });
        break;
      case 'ArrowRight':
        commit({ ...hsv, s: hsv.s + step });
        break;
      case 'ArrowUp':
        commit({ ...hsv, v: hsv.v + step });
        break;
      case 'ArrowDown':
        commit({ ...hsv, v: hsv.v - step });
        break;
      default:
        return;
    }
    event.preventDefault();
  };
  popup.onkeydown = (event) => {
    if (event.key === 'Escape' && !event.isComposing && !event.defaultPrevented) {
      event.preventDefault();
      event.stopPropagation();
      options.onClose(true);
    }
  };
  popup.onpointerdown = (event) => event.stopPropagation();
  backdrop.onpointerdown = () => options.onClose();
  function resize() {
    bounds = undefined;
    position();
  }
  function update(next: ColorPopoverSettings) {
    const changed = !owner || next.value !== options.value || next.anchor !== options.anchor ||
      next.allowAlpha !== options.allowAlpha;
    const formatChanged = next.format !== options.format;
    options = next;
    const anchor = 'getBoundingClientRect' in next.anchor ? next.anchor : host;
    if (anchor !== owner) {
      dropdown?.dispose();
      owner = anchor;
      dropdown = mountDropdown(anchor, popup, resize, backdrop);
      dropdown.observe(slider);
      const { signal } = dropdown;
      win.addEventListener('blur', release, { signal });
      win.addEventListener('scroll', () => { bounds = undefined; }, { capture: true, passive: true, signal });
    }
    if (changed) {
      const resolved = resolveColor(next.value, next.allowAlpha, anchor);
      if (resolved !== selectedColor) hsv = hexToHsv(resolved);
      selectedColor = resolved;
    }
    if (formatChanged || changed) {
      hex.value = formatColorInput(selectedColor, next.format);
      hex.setCustomValidity('');
      validation.update();
    }
    const t = next.t ?? english;
    popup.setAttribute('aria-label', next.ariaLabel ?? t('Choose color'));
    if (next.disabled) {
      popup.setAttribute('aria-busy', 'true');
      release();
    } else popup.removeAttribute('aria-busy');
    slider.setAttribute('aria-label', t('Color saturation and brightness'));
    slider.setAttribute('aria-disabled', String(!!next.disabled));
    slider.tabIndex = next.disabled ? -1 : 0;
    hue.disabled = hex.disabled = apply.disabled = !!next.disabled;
    hue.setAttribute('aria-label', t('Hue'));
    opacity.hidden = !next.allowAlpha;
    if (next.allowAlpha && (opacitySettings.label !== t('Opacity') || opacitySettings.disabled !== next.disabled)) {
      opacitySettings.label = t('Opacity');
      opacitySettings.disabled = next.disabled;
      opacitySlider.update(opacitySettings);
    }
    hex.maxLength = next.format && next.format !== 'hex' ? 64 : 9;
    hex.setAttribute('aria-label', t(inputLabels[next.format ?? 'hex']));
    apply.textContent = t('Apply');
    Array.from(palette.children).forEach((el, i) => {
      const button = el as HTMLButtonElement;
      button.disabled = !!next.disabled;
      button.setAttribute('aria-label', t('Use {color}', { color: swatches[i] }));
      button.setAttribute('aria-pressed', String(selectedColor.slice(0, 7) === swatches[i]));
      swatchTips[i].update();
    });
    if (footer !== next.footer) {
      footer?.parentNode?.removeChild(footer);
      footer = next.footer;
      if (footer) viewport.append(footer);
    }
    paint();
    position();
  }
  update(initial);
  const stopScroll = attachScrollArea(popup, viewport, { observeContent: true });
  if (!initial.disabled) slider.focus({ preventScroll: true });
  return {
    id: popup.id,
    update,
    dispose() {
      validation.dispose();
      opacitySlider.dispose();
      stopScroll();
      for (const tip of swatchTips) tip.dispose();
      release();
      dropdown?.dispose();
    },
  };
}

export function attachColorPicker(button: HTMLButtonElement, initial: ColorPickerSettings) {
  const doc = button.ownerDocument;
  let options = initial,
    popup: ReturnType<typeof createColorPickerPopover> | undefined;
  const tooltip = attachTooltip(button, () =>
    !options.disabled && !popup ? (button.getAttribute('aria-label') ?? undefined) : undefined,
  );
  button.type = 'button';
  button.className = 'app-color-picker-trigger';
  button.setAttribute('aria-haspopup', 'dialog');
  let contentFactory: ColorPickerSettings['createTriggerContent'];
  function close(restore = false, notify = true) {
    const current = popup;
    popup = undefined;
    current?.dispose();
    button.removeAttribute('aria-controls');
    button.setAttribute('aria-expanded', 'false');
    if (restore && !options.disabled) button.focus({ preventScroll: true });
    if (current && notify) options.onOpenChange?.(false);
  }
  function popupOptions(): ColorPopoverSettings {
    return {
      ...options,
      ariaLabel: button.getAttribute('aria-label') ?? undefined,
      anchor: button,
      onClose: close,
    };
  }
  button.onclick = () => {
    if (popup) close();
    else if (!options.disabled) {
      popup = createColorPickerPopover(button, popupOptions());
      button.setAttribute('aria-expanded', 'true');
      button.setAttribute('aria-controls', popup.id);
      options.onOpenChange?.(true);
    }
  };
  button.onkeydown = (event) => {
    if (popup && event.key === 'Escape' && !event.isComposing && !event.defaultPrevented) {
      event.preventDefault();
      close();
    }
  };
  function update(next: ColorPickerSettings) {
    options = next;
    const height = next.height ?? next.size;
    const width = next.width ?? next.size;
    const resolved = resolveColor(next.value, next.allowAlpha, button);
    const preview = /^var\(/.test(next.value.trim()) ||
      (!next.allowAlpha && doc.defaultView?.CSS?.supports?.('color', next.value)) ? next.value : resolved;
    button.disabled = !!next.disabled;
    if (next.disabled) close();
    button.classList.toggle('app-color-picker-trigger--custom', !!next.createTriggerContent);
    button.toggleAttribute('data-alpha', colorAlpha(resolved) < 1);
    button.setAttribute('aria-label', next.ariaLabel ?? next.title ?? (next.t ?? english)('Choose color'));
    tooltip.update();
    button.setAttribute('aria-expanded', String(!!popup));
    button.style.width = width === undefined ? '' : width + 'px';
    button.style.height = height === undefined ? '' : height + 'px';
    button.style.setProperty('--color-picker-value', preview);
    if (contentFactory !== next.createTriggerContent) {
      contentFactory = next.createTriggerContent;
      button.replaceChildren(...(contentFactory ? [contentFactory(doc)] : []));
    }
    popup?.update(popupOptions());
  }
  update(initial);
  return {
    update,
    dispose() {
      close(false, false);
      tooltip.dispose();
      button.onclick = null;
      button.onkeydown = null;
      button.replaceChildren();
    },
  };
}
export const createColorPicker = (host: HTMLElement, settings: ColorPickerSettings) =>
  mountElement(host, 'button', attachColorPicker, settings);
