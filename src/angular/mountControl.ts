/** Mounts control. */

import { DestroyRef, ElementRef, afterRenderEffect, inject } from '@angular/core';
import { bindControl, type ControlFactory } from '../dom/control';

export function mountControl<S>(mount: ControlFactory<S>, read: () => S) {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const binding = bindControl(mount);
  afterRenderEffect(() => binding.render(host, read()));
  inject(DestroyRef).onDestroy(binding.dispose);
}
