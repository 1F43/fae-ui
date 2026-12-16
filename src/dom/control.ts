/** Provides a shared mount and update contract for browser controls. */

export interface Control<S> {
  update(settings: S): void;
  dispose(): void;
}

export type ControlFactory<S, E extends HTMLElement = HTMLElement> = (host: E, settings: S) => Control<S>;

export function bindControl<S, E extends HTMLElement>(mount: ControlFactory<S, E>) {
  let host: E | undefined;
  let control: Control<S> | undefined;

  function dispose() {
    const previous = control;
    host = undefined;
    control = undefined;
    previous?.dispose();
  }

  function render(element: E | null, settings: S) {
    if (host !== element) dispose();
    if (!element) return;
    if (control) control.update(settings);
    else {
      control = mount(element, settings);
      host = element;
    }
  }

  return { render, dispose };
}

export function mountElement<K extends keyof HTMLElementTagNameMap, S>(
  host: HTMLElement,
  tag: K,
  attach: ControlFactory<S, HTMLElementTagNameMap[K]>,
  settings: S,
) {
  const root = host.ownerDocument.createElement(tag);
  host.append(root);
  try {
    const view = attach(root, settings);
    return {
      update: (next: S) => view.update(next),
      dispose() {
        try {
          view.dispose();
        } finally {
          root.remove();
        }
      },
    };
  } catch (error) {
    root.remove();
    throw error;
  }
}
