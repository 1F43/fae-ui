/** Defines owner document for define control. */

import { bindControl, type ControlFactory } from '../dom/control';

export function defineControl<S>(
  name: string,
  mount: ControlFactory<S>,
  ownerDocument: Document = document,
  preserveOnMove = false,
) {
  const view = ownerDocument.defaultView;
  if (!view || view.customElements.get(name)) return;
  view.customElements.define(
    name,
    class extends view.HTMLElement {
      private current?: S;
      private readonly binding = bindControl(mount);
      get settings() {
        return this.current;
      }
      set settings(value: S | undefined) {
        this.current = value;
        this.render();
      }
      connectedCallback() {
        if (Object.prototype.hasOwnProperty.call(this, 'settings')) {
          const settings = this.settings;
          Reflect.deleteProperty(this, 'settings');
          this.settings = settings;
        } else this.render();
      }
      disconnectedCallback() {
        if (preserveOnMove && this.isConnected && this.current) return;
        this.binding.dispose();
      }
      private render() {
        if (!this.isConnected || !this.current) {
          this.disconnectedCallback();
          return;
        }
        this.binding.render(this, this.current);
      }
    },
  );
}
