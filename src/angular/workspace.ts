/** Mounts browser controls such as text field, text area, multi select through Angular inputs and lifecycle hooks. */

import {
  createTooltip,
  type TooltipSettings,
  createTextField,
  createTextArea,
  createMultiSelect,
  createTagInput,
  createRadioGroup,
  createSlider,
  createRangeSlider,
  createSplitButton,
  createSplitToggle,
  createToolFlyout,
  createToast,
  createIcon,
  createScrollArea,
  createHorizontalOverflowScroller,
  createHintMessage,
  createPanelHintMessage,
  createSlimLoader,
  createSpinner,
  createHoverCard,
  createDialogHeader,
  createDialogHeaderActionButton,
  createDialogCloseButton,
  type TextFieldSettings,
  type TextAreaSettings,
  type MultiSelectSettings,
  type TagInputSettings,
  type RadioGroupSettings,
  type SliderSettings,
  type RangeSliderSettings,
  type SplitButtonSettings,
  type SplitToggleSettings,
  type ToolFlyoutSettings,
  type ToastSettings,
  type IconSettings,
  type ScrollAreaSettings,
  type HorizontalOverflowSettings,
  type HintSettings,
  type LoaderSettings,
  type SpinnerSettings,
  type HoverCardSettings,
  type DialogHeaderSettings,
  type DialogButtonSettings,
} from '../dom/controls';
import { Component, input } from '@angular/core';
import { mountControl } from './mountControl';
@Component({ selector: 'ui-text-field', standalone: true, template: '' })
export class TextField {
  readonly settings = input.required<TextFieldSettings>();
  constructor() {
    mountControl(createTextField, () => this.settings());
  }
}
@Component({ selector: 'ui-text-area', standalone: true, template: '' })
export class TextArea {
  readonly settings = input.required<TextAreaSettings>();
  constructor() {
    mountControl(createTextArea, () => this.settings());
  }
}
@Component({ selector: 'ui-multi-select', standalone: true, template: '' })
export class MultiSelect {
  readonly settings = input.required<MultiSelectSettings>();
  constructor() {
    mountControl(createMultiSelect, () => this.settings());
  }
}
@Component({ selector: 'ui-tag-input', standalone: true, template: '' })
export class TagInput {
  readonly settings = input.required<TagInputSettings>();
  constructor() {
    mountControl(createTagInput, () => this.settings());
  }
}
@Component({ selector: 'ui-radio-group', standalone: true, template: '' })
export class RadioGroup {
  readonly settings = input.required<RadioGroupSettings>();
  constructor() {
    mountControl(createRadioGroup, () => this.settings());
  }
}
@Component({ selector: 'ui-slider', standalone: true, template: '' })
export class Slider {
  readonly settings = input.required<SliderSettings>();
  constructor() {
    mountControl(createSlider, () => this.settings());
  }
}
@Component({ selector: 'ui-range-slider', standalone: true, template: '' })
export class RangeSlider {
  readonly settings = input.required<RangeSliderSettings>();
  constructor() {
    mountControl(createRangeSlider, () => this.settings());
  }
}
@Component({ selector: 'ui-split-button', standalone: true, template: '' })
export class SplitButton {
  readonly settings = input.required<SplitButtonSettings>();
  constructor() {
    mountControl(createSplitButton, () => this.settings());
  }
}
@Component({ selector: 'ui-split-toggle', standalone: true, template: '' })
export class SplitToggle {
  readonly settings = input.required<SplitToggleSettings>();
  constructor() {
    mountControl(createSplitToggle, () => this.settings());
  }
}
@Component({ selector: 'ui-tool-flyout', standalone: true, template: '' })
export class ToolFlyout {
  readonly settings = input.required<ToolFlyoutSettings>();
  constructor() {
    mountControl(createToolFlyout, () => this.settings());
  }
}
@Component({ selector: 'ui-toast', standalone: true, template: '' })
export class Toast {
  readonly settings = input.required<ToastSettings>();
  constructor() {
    mountControl(createToast, () => this.settings());
  }
}
@Component({ selector: 'ui-icon', standalone: true, template: '' })
export class Icon {
  readonly settings = input.required<IconSettings>();
  constructor() {
    mountControl(createIcon, () => this.settings());
  }
}
@Component({ selector: 'ui-scroll-area, ui-scroll-container', standalone: true, template: '' })
export class ScrollArea {
  readonly settings = input.required<ScrollAreaSettings>();
  constructor() {
    mountControl(createScrollArea, () => this.settings());
  }
}
export { ScrollArea as ScrollContainer };
@Component({ selector: 'ui-horizontal-overflow-scroller', standalone: true, template: '' })
export class HorizontalOverflowScroller {
  readonly settings = input.required<HorizontalOverflowSettings>();
  constructor() {
    mountControl(createHorizontalOverflowScroller, () => this.settings());
  }
}
@Component({ selector: 'ui-hint-message', standalone: true, template: '' })
export class HintMessage {
  readonly settings = input.required<HintSettings>();
  constructor() {
    mountControl(createHintMessage, () => this.settings());
  }
}
@Component({ selector: 'ui-panel-hint-message', standalone: true, template: '' })
export class PanelHintMessage {
  readonly settings = input.required<HintSettings>();
  constructor() {
    mountControl(createPanelHintMessage, () => this.settings());
  }
}
@Component({ selector: 'ui-slim-loader', standalone: true, template: '' })
export class SlimLoader {
  readonly settings = input.required<LoaderSettings>();
  constructor() {
    mountControl(createSlimLoader, () => this.settings());
  }
}
@Component({ selector: 'ui-spinner', standalone: true, template: '' })
export class Spinner {
  readonly settings = input.required<SpinnerSettings>();
  constructor() {
    mountControl(createSpinner, () => this.settings());
  }
}
@Component({ selector: 'ui-hover-card', standalone: true, template: '' })
export class HoverCard {
  readonly settings = input.required<HoverCardSettings>();
  constructor() {
    mountControl(createHoverCard, () => this.settings());
  }
}
@Component({ selector: 'ui-dialog-header', standalone: true, template: '' })
export class DialogHeader {
  readonly settings = input.required<DialogHeaderSettings>();
  constructor() {
    mountControl(createDialogHeader, () => this.settings());
  }
}
@Component({ selector: 'ui-dialog-header-action-button, ui-header-action-button', standalone: true, template: '' })
export class DialogHeaderActionButton {
  readonly settings = input.required<DialogButtonSettings>();
  constructor() {
    mountControl(createDialogHeaderActionButton, () => this.settings());
  }
}
@Component({ selector: 'ui-dialog-close-button, ui-close-button', standalone: true, template: '' })
export class DialogCloseButton {
  readonly settings = input.required<DialogButtonSettings>();
  constructor() {
    mountControl(createDialogCloseButton, () => this.settings());
  }
}
export { DialogHeaderActionButton as HeaderActionButton, DialogCloseButton as CloseButton };

@Component({ selector: 'ui-tooltip', standalone: true, template: '' })
export class Tooltip {
  readonly settings = input.required<TooltipSettings>();
  constructor() {
    mountControl(createTooltip, () => this.settings());
  }
}
