/** Mounts browser controls such as splitter through Angular inputs and lifecycle hooks. */

import { Component, input } from '@angular/core';
import { createSplitter, type StandaloneSplitterOptions } from '../splitter/createSplitter';
import { mountControl } from './mountControl';

@Component({
  selector: 'ui-splitter',
  standalone: true,
  template: '',
  styles: [':host { display: contents; }'],
})
export class Splitter {
  readonly options = input.required<StandaloneSplitterOptions>();

  constructor() {
    mountControl(createSplitter, this.options);
  }
}
