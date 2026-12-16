/** Mounts browser controls such as context menu, dialog, confirmation dialog through Angular inputs and lifecycle hooks. */

import {
  createConfirmationDialog,
  createDialog,
  createTextInputDialog,
  openContextMenu,
  type ConfirmationSettings,
  type ContextMenuSettings,
  type DialogSettings,
  type TextInputSettings,
} from '../dom/controls';
import { mountControl } from './mountControl';
import { Component, input } from '@angular/core';

@Component({ selector: 'ui-context-menu', standalone: true, template: '' })
export class ContextMenu {
  readonly settings = input.required<ContextMenuSettings>();
  constructor() {
    mountControl(openContextMenu, () => this.settings());
  }
}

@Component({ selector: 'ui-dialog', standalone: true, template: '' })
export class Dialog {
  readonly settings = input.required<DialogSettings>();
  constructor() {
    mountControl(createDialog, () => this.settings());
  }
}

@Component({ selector: 'ui-confirmation-dialog', standalone: true, template: '' })
export class ConfirmationDialog {
  readonly settings = input.required<ConfirmationSettings>();
  constructor() {
    mountControl(createConfirmationDialog, () => this.settings());
  }
}

@Component({ selector: 'ui-text-input-dialog', standalone: true, template: '' })
export class TextInputDialog {
  readonly settings = input.required<TextInputSettings>();
  constructor() {
    mountControl(createTextInputDialog, () => this.settings());
  }
}
