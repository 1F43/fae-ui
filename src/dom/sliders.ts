/** Manages value changes for sliders. */

import { mountElement } from './control';
import { nextStepValue } from './numberStepper';

interface Bounds {
  label: string;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  orientation?: 'horizontal' | 'vertical';
}
export interface SliderSettings extends Bounds {
  value: number;
  onChange(value: number): void;
  onChangeEnd?(value: number): void;
}
export interface RangeSliderSettings extends Bounds {
  value: readonly [number, number];
  onChange(value: [number, number]): void;
  onChangeEnd?(value: [number, number]): void;
  minStepsBetweenThumbs?: number;
}
function slider<S extends SliderSettings | RangeSliderSettings>(host: HTMLElement, initial: S, dual: boolean) {
  return mountElement(
    host,
    'div',
    (root, settings) => {
      const doc = root.ownerDocument,
        track = doc.createElement('div'),
        caption = doc.createElement('span'),
        output = doc.createElement('output');
      root.className = 'ui-slider';
      track.className = dual ? 'ui-range-track' : 'ui-slider-track';
      root.setAttribute('role', 'group');
      root.append(caption, track, output);
      const rangeValue = (): [number, number] => [inputs[0].valueAsNumber, inputs[1].valueAsNumber];
      const step = () => settings.step && settings.step > 0 ? settings.step : 1;
      const gap = () => {
        const steps = Math.max(0, Math.floor((settings as RangeSliderSettings).minStepsBetweenThumbs ?? 0));
        const available = Math.max(0, Math.floor((settings.max - settings.min) / step() + 1e-9));
        return Math.min(available, Number.isFinite(steps) ? steps : 0);
      };
      const inputs = Array.from({ length: dual ? 2 : 1 }, (_, i) => {
        const input = doc.createElement('input');
        input.type = 'range';
        track.append(input);
        input.oninput = () => {
          if (dual) {
            const value = rangeValue();
            const limit = nextStepValue(value[1 - i], i === 0 ? -gap() : gap(), step());
            input.value = String(i === 0 ? Math.min(value[0], limit) : Math.max(value[1], limit));
            value[i] = input.valueAsNumber;
            output.value = value.join(' – ');
            (settings as RangeSliderSettings).onChange(value);
          } else {
            output.value = input.value;
            (settings as SliderSettings).onChange(input.valueAsNumber);
          }
        };
        input.onchange = () => {
          if (dual) (settings as RangeSliderSettings).onChangeEnd?.(rangeValue());
          else (settings as SliderSettings).onChangeEnd?.(input.valueAsNumber);
        };
        return input;
      });
      function update(next: S) {
        settings = next;
        caption.textContent = next.label;
        root.setAttribute('aria-label', next.label);
        const orientation = next.orientation ?? 'horizontal';
        root.dataset.orientation = orientation;
        const values = typeof next.value === 'number' ? [next.value] : [...next.value];
        inputs.forEach((input, i) => {
          input.min = String(next.min);
          input.max = String(next.max);
          input.step = String(step());
          input.value = String(values[i]);
          input.disabled = !!next.disabled;
          input.setAttribute('aria-orientation', orientation);
          input.setAttribute('aria-label', next.label + (dual ? (i ? ' maximum' : ' minimum') : ''));
        });
        if (dual && gap()) {
          const [low, high] = rangeValue();
          const maxStep = Math.floor((next.max - next.min) / step() + 1e-9);
          const maxLow = nextStepValue(next.min, maxStep - gap(), step());
          const start = Math.min(low, maxLow);
          inputs[0].value = String(start);
          inputs[1].value = String(Math.max(high, nextStepValue(inputs[0].valueAsNumber, gap(), step())));
        }
        output.value = inputs.map((i) => i.value).join(' – ');
      }
      update(settings);
      return {
        update,
        dispose() {
          for (const input of inputs) input.oninput = input.onchange = null;
        },
      };
    },
    initial,
  );
}
export const createSlider = (host: HTMLElement, settings: SliderSettings) => slider(host, settings, false);
export const createRangeSlider = (host: HTMLElement, settings: RangeSliderSettings) =>
  slider(host, settings, true);
