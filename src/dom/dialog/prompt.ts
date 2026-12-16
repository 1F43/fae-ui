/** Mounts a labelled input dialog and handles submission, cancellation, and cleanup. */

import { attachScrollArea } from '../scrollArea';
import type { ConfirmationSettings, PromptSettings, TextInputSettings } from './settings';
import { setSurfaceElevation } from '../surfaceElevation';
import { localeBinding, makeShell } from './shell';

function createPrompt<S extends TextInputSettings>(
  anchor: HTMLElement,
  initial: S,
  mode: 'confirmation' | 'rename' | 'input',
  acceptValue: (settings: S, value: string) => void,
  useHost: boolean,
) {
  const text = mode !== 'confirmation';
  const doc = anchor.ownerDocument;
  let settings = initial,
    disposed = false;
  const confirm = doc.createElement('button'),
    cancel = doc.createElement('button'),
    input = text ? doc.createElement('input') : undefined;
  function reject() {
    (settings.onCancel ?? settings.onClose)?.();
  }
  const shell = makeShell(
    anchor,
    true,
    () => ({ ...settings, initialFocus: settings.initialFocus ?? (() => input ?? confirm) }),
    reject,
    useHost,
  );
  const title = doc.createElement('h3'),
    message = doc.createElement('p'),
    actions = doc.createElement('div');
  title.className = 'app-dialog-title';
  message.className = 'app-dialog-message';
  actions.className = 'app-dialog-actions';
  title.id = shell.id + '-title';
  message.id = shell.id + '-message';
  shell.panel.setAttribute('aria-labelledby', title.id);
  shell.panel.setAttribute('aria-describedby', message.id);
  cancel.type = confirm.type = 'button';
  cancel.className = 'accent-button';
  cancel.onclick = reject;
  function valid() {
    confirm.disabled = mode === 'rename' && !input?.value.trim();
  }
  function accept() {
    const value = input?.value ?? '';
    if (mode !== 'rename' || value.trim()) acceptValue(settings, mode === 'rename' ? value.trim() : value);
  }
  confirm.onclick = accept;
  actions.append(cancel, confirm);
  const viewport = doc.createElement('div');
  viewport.className = 'ui-prompt-viewport';
  shell.panel.append(viewport);
  viewport.append(title, message);
  if (input) {
    input.type = 'text';
    input.className = 'ui-field-input app-dialog-input';
    input.value = initial.value ?? '';
    input.oninput = valid;
    input.onchange = valid;
    viewport.append(input);
  }
  viewport.append(actions);
  let stopScroll: (() => void) | undefined;
  shell.panel.onkeydown = (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.defaultPrevented) return;
    e.stopPropagation();
    if ((e.target as Element).closest('button')) return;
    e.preventDefault();
    accept();
  };
  const locale = localeBinding<TextInputSettings>((t) => {
    confirm.textContent = settings.confirmText ?? t(mode === 'rename' ? 'OK' : 'Confirm');
    cancel.textContent = settings.cancelText ?? t('Cancel');
  });
  function update(next: S) {
    settings = next;
    shell.panel.className = [
      'ui-native-dialog',
      'app-dialog-panel',
      'app-dialog-panel--compact',
      next.surface === 'primary' && 'app-dialog-panel--compact-primary',
      next.className,
    ]
      .filter(Boolean)
      .join(' ');
    setSurfaceElevation(shell.panel, next.elevation);
    title.textContent = next.title;
    message.textContent = next.message;
    if (next.showCancel === false) cancel.remove();
    else if (!cancel.parentNode) actions.prepend(cancel);
    confirm.className =
      'accent-button colored-accent-button' + (next.type === 'danger' ? ' danger-accent-button' : '');
    if (input) {
      input.placeholder = next.placeholder ?? '';
      input.setAttribute('aria-label', next.inputLabel ?? next.title);
    }
    valid();
    locale.update(next);
    shell.panel.toggleAttribute('data-motion-disabled', next.animate === false);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    stopScroll?.();
    locale.dispose();
    shell.dispose();
  }
  try {
    update(initial);
    shell.open();
    stopScroll = attachScrollArea(shell.panel, viewport, { observeContent: true });
    if (mode === 'rename') input?.select();
  } catch (e) {
    dispose();
    throw e;
  }
  return { element: shell.panel, update, dispose, close: () => shell.animateExit(dispose) };
}
export function createConfirmationDialog(host: HTMLElement, settings: ConfirmationSettings) {
  return createPrompt(host, settings, 'confirmation', (next) => next.onConfirm?.(), true);
}
export function createTextInputDialog(host: HTMLElement, settings: TextInputSettings) {
  return createPrompt(host, settings, 'rename', (next, value) => next.onConfirm?.(value), true);
}
function showPrompt<T, S extends TextInputSettings>(
  anchor: HTMLElement,
  initial: S,
  mode: 'confirmation' | 'input',
  cancelled: T,
  accepted: (value: string) => T,
) {
  let complete!: (answer: T) => void,
    closed = false;
  const result = new Promise<T>((resolve) => {
    complete = resolve;
  });
  let settings = initial;
  function finish(answer: T) {
    if (closed) return;
    closed = true;
    view.close();
    complete(answer);
    settings.onClose?.();
  }
  function close() {
    finish(cancelled);
  }
  function bind(next: S) {
    return {
      ...next,
      onCancel: () => {
        close();
        next.onCancel?.();
      },
      onClose: close,
    };
  }
  const view = createPrompt(anchor, bind(initial), mode, (_, value) => finish(accepted(value)), false);
  function update(next: S) {
    settings = next;
    view.update(bind(next));
  }
  return {
    element: view.element,
    update,
    setTitle(title: string) {
      update({ ...settings, title });
    },
    close,
    result,
  };
}
export function showConfirmationDialog(anchor: HTMLElement, settings: PromptSettings) {
  return showPrompt(anchor, settings, 'confirmation', false, () => true);
}
export function showTextInputDialog(anchor: HTMLElement, settings: Omit<TextInputSettings, 'onConfirm'>) {
  return showPrompt<string | null, typeof settings>(anchor, settings, 'input', null, (value) => value);
}
