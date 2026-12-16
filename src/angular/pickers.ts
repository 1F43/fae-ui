/** Mounts browser controls such as color picker, color picker popover, temporal picker through Angular inputs and lifecycle hooks. */

import {
  createColorPicker,
  createColorPickerPopover,
  createDatePicker,
  createDateTimePicker,
  createTemporalPicker,
  createTimePicker,
  type ColorPickerSettings,
  type ColorPopoverSettings,
  type DateOrTimeSettings,
  type TemporalPickerSettings,
} from '../dom/controls';
import { mountControl } from './mountControl';
import { Component, input } from '@angular/core';

@Component({ selector: 'ui-color-picker', standalone: true, template: '' })
export class ColorPicker {
  readonly settings = input.required<ColorPickerSettings>();
  constructor() {
    mountControl<ColorPickerSettings>(createColorPicker, () => this.settings());
  }
}

@Component({ selector: 'ui-color-picker-popover', standalone: true, template: '' })
export class ColorPickerPopover {
  readonly settings = input.required<ColorPopoverSettings>();
  constructor() {
    mountControl<ColorPopoverSettings>(createColorPickerPopover, () => this.settings());
  }
}

@Component({ selector: 'ui-temporal-picker', standalone: true, template: '' })
export class TemporalPicker {
  readonly settings = input.required<TemporalPickerSettings>();
  constructor() {
    mountControl<TemporalPickerSettings>(createTemporalPicker, () => this.settings());
  }
}

@Component({ selector: 'ui-date-picker', standalone: true, template: '' })
export class DatePicker {
  readonly settings = input.required<DateOrTimeSettings>();
  constructor() {
    mountControl<DateOrTimeSettings>(createDatePicker, () => this.settings());
  }
}

@Component({ selector: 'ui-time-picker', standalone: true, template: '' })
export class TimePicker {
  readonly settings = input.required<DateOrTimeSettings>();
  constructor() {
    mountControl<DateOrTimeSettings>(createTimePicker, () => this.settings());
  }
}

@Component({ selector: 'ui-date-time-picker', standalone: true, template: '' })
export class DateTimePicker {
  readonly settings = input.required<DateOrTimeSettings>();
  constructor() {
    mountControl<DateOrTimeSettings>(createDateTimePicker, () => this.settings());
  }
}
