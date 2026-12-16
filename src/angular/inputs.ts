/** Mounts browser controls such as number input, checkbox, toggle switch through Angular inputs and lifecycle hooks. */

import {
  createCheckbox,
  createCopyableLabel,
  createCountrySelector,
  createEmailInput,
  createFilePicker,
  createDropZone,
  createNumberInput,
  createPhoneInput,
  createSearchInput,
  createToggleSwitch,
  type CheckboxSettings,
  type ContactInputSettings,
  type CopyableLabelSettings,
  type CountrySelectorSettings,
  type FilePickerSettings,
  type DropZoneSettings,
  type NumberInputSettings,
  type SearchInputSettings,
  type ToggleSwitchSettings,
} from '../dom/controls';
import { mountControl } from './mountControl';
import { Component, input } from '@angular/core';

@Component({ selector: 'ui-number-input', standalone: true, template: '' })
export class NumberInput {
  readonly settings = input.required<NumberInputSettings>();
  constructor() {
    mountControl<NumberInputSettings>(createNumberInput, () => this.settings());
  }
}

@Component({ selector: 'ui-checkbox', standalone: true, template: '' })
export class Checkbox {
  readonly settings = input.required<CheckboxSettings>();
  constructor() {
    mountControl<CheckboxSettings>(createCheckbox, () => this.settings());
  }
}

@Component({ selector: 'ui-toggle-switch', standalone: true, template: '' })
export class ToggleSwitch {
  readonly settings = input.required<ToggleSwitchSettings>();
  constructor() {
    mountControl<ToggleSwitchSettings>(createToggleSwitch, () => this.settings());
  }
}

@Component({ selector: 'ui-country-selector', standalone: true, template: '' })
export class CountrySelector {
  readonly settings = input.required<CountrySelectorSettings>();
  constructor() {
    mountControl<CountrySelectorSettings>(createCountrySelector, () => this.settings());
  }
}

@Component({ selector: 'ui-email-input', standalone: true, template: '' })
export class EmailInput {
  readonly settings = input.required<ContactInputSettings>();
  constructor() {
    mountControl<ContactInputSettings>(createEmailInput, () => this.settings());
  }
}

@Component({ selector: 'ui-phone-input', standalone: true, template: '' })
export class PhoneInput {
  readonly settings = input.required<ContactInputSettings>();
  constructor() {
    mountControl<ContactInputSettings>(createPhoneInput, () => this.settings());
  }
}

@Component({ selector: 'ui-file-picker, ui-file-input', standalone: true, template: '' })
export class FilePicker {
  readonly settings = input.required<FilePickerSettings>();
  constructor() {
    mountControl<FilePickerSettings>(createFilePicker, () => this.settings());
  }
}
export { FilePicker as FileInput };

@Component({ selector: 'ui-drop-zone', standalone: true, template: '' })
export class DropZone {
  readonly settings = input.required<DropZoneSettings>();
  constructor() {
    mountControl<DropZoneSettings>(createDropZone, () => this.settings());
  }
}

@Component({ selector: 'ui-copyable-label', standalone: true, template: '' })
export class CopyableLabel {
  readonly settings = input.required<CopyableLabelSettings>();
  constructor() {
    mountControl<CopyableLabelSettings>(createCopyableLabel, () => this.settings());
  }
}

@Component({ selector: 'ui-search-input', standalone: true, template: '' })
export class SearchInput {
  readonly settings = input.required<SearchInputSettings>();
  constructor() {
    mountControl<SearchInputSettings>(createSearchInput, () => this.settings());
  }
}
