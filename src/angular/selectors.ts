/** Mounts browser controls such as tab selector, combo box, mode toggle through Angular inputs and lifecycle hooks. */

import { createCodeBlock } from '../dom/codeBlock';
import {
  createToolbarDropdown, type ToolbarDropdownSettings,
  createModeSelector, type ModeSelectorSettings,
  createFilterToolbar, type FilterToolbarSettings,
} from '../dom/controls';
import {
  createCheckTree,
  createFileTree,
  createTypeTable,
  type TypeTableSettings,
  type CodeBlockSettings,
  createImage,
  createImageComparison,
  type ImageComparisonSettings,
  createImageCropper,
  type ImageCropperSettings,
  type FileTreeSettings,
  type ImageSettings,
  createComboBox,
  createFilterChips,
  createModeToggle,
  createChoiceToggle,
  createTabSelector,
  type CheckTreeSettings,
  type ChoiceSettings,
  type ComboBoxSettings,
  type ChoiceToggleSettings,
  type TabSelectorOptions,
} from '../dom/controls';
import { mountControl } from './mountControl';
import { Component, input, output } from '@angular/core';

@Component({ selector: 'ui-tab-selector', standalone: true, template: '' })
export class TabSelector {
  readonly settings = input.required<Omit<TabSelectorOptions, 'onChange'>>();
  readonly selectionChange = output<string>();
  constructor() {
    mountControl(createTabSelector, () => ({
      ...this.settings(),
      onChange: (value) => this.selectionChange.emit(value),
    }));
  }
}

@Component({ selector: 'ui-combo-box', standalone: true, template: '' })
export class ComboBox {
  readonly settings = input.required<Omit<ComboBoxSettings, 'onChange'>>();
  readonly selectionChange = output<string>();
  constructor() {
    mountControl(createComboBox, () => ({
      ...this.settings(),
      onChange: (value) => this.selectionChange.emit(value),
    }));
  }
}

@Component({ selector: 'ui-mode-toggle', standalone: true, template: '' })
export class ModeToggle {
  readonly settings = input.required<ChoiceSettings>();
  constructor() {
    mountControl<ChoiceSettings>(createModeToggle, () => this.settings());
  }
}

@Component({ selector: 'ui-filter-chips, ui-filter-selector', standalone: true, template: '' })
export class FilterChips {
  readonly settings = input.required<ChoiceSettings>();
  constructor() {
    mountControl<ChoiceSettings>(createFilterChips, () => this.settings());
  }
}
export { FilterChips as FilterSelector };

@Component({ selector: 'ui-file-tree', standalone: true, template: '' })
export class FileTree {
  readonly settings = input.required<FileTreeSettings>();
  constructor() {
    mountControl(createFileTree, () => this.settings());
  }
}

@Component({ selector: 'ui-type-table', standalone: true, template: '' })
export class TypeTable {
  readonly settings = input.required<TypeTableSettings>();
  constructor() { mountControl<TypeTableSettings>(createTypeTable, () => this.settings()); }
}

@Component({ selector: 'ui-code-block', standalone: true, template: '' })
export class CodeBlock {
  readonly settings = input.required<CodeBlockSettings>();
  constructor() { mountControl(createCodeBlock, () => this.settings()); }
}

@Component({ selector: 'ui-image-comparison', standalone: true, template: '' })
export class ImageComparison {
  readonly settings = input.required<ImageComparisonSettings>();
  constructor() { mountControl(createImageComparison, () => this.settings()); }
}

@Component({ selector: 'ui-image-cropper', standalone: true, template: '' })
export class ImageCropper {
  readonly settings = input.required<ImageCropperSettings>();
  constructor() { mountControl(createImageCropper, () => this.settings()); }
}

@Component({ selector: 'ui-image', standalone: true, template: '' })
export class Image {
  readonly settings = input.required<ImageSettings>();
  constructor() {
    mountControl(createImage, () => this.settings());
  }
}

@Component({ selector: 'ui-check-tree', standalone: true, template: '' })
export class CheckTree {
  readonly settings = input.required<CheckTreeSettings>();
  constructor() {
    mountControl<CheckTreeSettings>(createCheckTree, () => this.settings());
  }
}

@Component({ selector: 'ui-choice-toggle', standalone: true, template: '' })
export class ChoiceToggle {
  readonly settings = input.required<ChoiceToggleSettings>();
  constructor() {
    mountControl(createChoiceToggle, () => this.settings());
  }
}

@Component({ selector: 'ui-segmented-toggle', standalone: true, template: '' })
export class SegmentedToggle extends ChoiceToggle {}

@Component({ selector: 'ui-toolbar-dropdown', standalone: true, template: '' })
export class ToolbarDropdown {
  readonly settings = input.required<ToolbarDropdownSettings>();
  constructor() {
    mountControl<ToolbarDropdownSettings>(createToolbarDropdown, () => this.settings());
  }
}

@Component({ selector: 'ui-mode-selector', standalone: true, template: '' })
export class ModeSelector {
  readonly settings = input.required<ModeSelectorSettings>();
  constructor() {
    mountControl<ModeSelectorSettings>(createModeSelector, () => this.settings());
  }
}

@Component({ selector: 'ui-filter-toolbar', standalone: true, template: '' })
export class FilterToolbar {
  readonly settings = input.required<FilterToolbarSettings>();
  constructor() {
    mountControl<FilterToolbarSettings>(createFilterToolbar, () => this.settings());
  }
}
