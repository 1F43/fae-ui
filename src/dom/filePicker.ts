/** Manages selection for file picker. */

import { attachTooltip } from './tooltip';
import { mountElement } from './control';
import { ExportIcon } from './icons/documents';
import { renderIcon } from './renderIcon';

export interface FileInputRejection {
  file: File;
  reason: 'type' | 'size' | 'count';
}

export interface FileInputSettings {
  ariaLabel: string;
  accept?: string;
  buttonLabel?: string;
  className?: string;
  disabled?: boolean;
  emptyLabel?: string;
  fileName?: string | null;
  invalid?: boolean;
  invalidMessage?: string;
  selectionMode?: 'single' | 'multiple' | 'directory';
  dropEnabled?: boolean;
  maxFiles?: number;
  maxFileSize?: number;
  onDragActiveChange?(active: boolean): void;
  onReject?(files: readonly FileInputRejection[]): void;
  onSelect?(file: File): void;
  onFilesChange?(files: readonly File[]): void;
}
export type FilePickerSettings = FileInputSettings;

export interface DropZoneSettings extends Omit<FileInputSettings, 'dropEnabled' | 'fileName' | 'selectionMode'> {
  compact?: boolean;
  description?: string;
  selectionMode?: 'single' | 'multiple';
}

type FileControlSettings = FileInputSettings & Pick<DropZoneSettings, 'compact' | 'description'>;

function attachFileControl(root: HTMLElement, initial: FileControlSettings, dropZone = false) {
  const doc = root.ownerDocument;
  const input = doc.createElement('input'),
    button = doc.createElement('button');
  const label = doc.createElement('span'),
    action = doc.createElement('span');
  const description = dropZone ? doc.createElement('span') : undefined;
  const icon = renderIcon(doc, ExportIcon({ size: 'var(--icon-size)' }));
  icon.setAttribute('class', 'ui-file-picker__icon');
  input.type = 'file';
  input.className = 'ui-file-picker__native';
  input.tabIndex = -1;
  input.setAttribute('aria-hidden', 'true');
  button.type = 'button';
  button.className = 'ui-file-picker__button';
  action.className = dropZone ? 'ui-file-picker__action ui-standard-button' : 'ui-file-picker__action';
  action.setAttribute('aria-hidden', 'true');
  button.append(icon, label, action);
  if (description) {
    description.className = 'ui-drop-zone__description';
    button.append(description);
  }
  root.append(input, button);
  let options = initial;
  let dragDepth = 0;
  function setDragDepth(depth: number) {
    const wasActive = dragDepth > 0;
    dragDepth = depth;
    const active = depth > 0;
    if (active === wasActive) return;
    root.toggleAttribute('data-drag-active', active);
    options.onDragActiveChange?.(active);
  }
  const isFileDrag = (event: DragEvent) => options.dropEnabled && !options.disabled &&
    options.selectionMode !== 'directory' && event.dataTransfer?.types.includes('Files');
  function select(files: File[]) {
    if (!files.length || options.disabled) return;
    const accepted: File[] = [], rejected: FileInputRejection[] = [];
    const types = (options.selectionMode === 'directory' ? '' : options.accept ?? '')
      .toLowerCase().split(',').map((type) => type.trim()).filter(Boolean);
    const maxFiles = Math.min(options.selectionMode === 'multiple' || options.selectionMode === 'directory'
      ? Infinity : 1, options.maxFiles ?? Infinity);
    for (const file of files) {
      const name = file.name.toLowerCase(), mime = file.type.toLowerCase();
      if (types.length && !types.some((type) => type.startsWith('.') ? name.endsWith(type)
        : type.endsWith('/*') ? mime.startsWith(type.slice(0, -1)) : mime === type))
        rejected.push({ file, reason: 'type' });
      else if (file.size > (options.maxFileSize ?? Infinity)) rejected.push({ file, reason: 'size' });
      else if (accepted.length >= maxFiles) rejected.push({ file, reason: 'count' });
      else accepted.push(file);
    }
    if (rejected.length) options.onReject?.(rejected);
    if (accepted.length) {
      options.onFilesChange?.(accepted);
      options.onSelect?.(accepted[0]);
    }
  }
  root.ondragenter = (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    setDragDepth(dragDepth + 1);
  };
  root.ondragover = (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.dataTransfer!.dropEffect = 'copy';
  };
  root.ondragleave = () => setDragDepth(Math.max(0, dragDepth - 1));
  root.ondrop = (event) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    setDragDepth(0);
    select(Array.from(event.dataTransfer!.files));
  };
  const tooltip = attachTooltip(button, () => options.disabled ? undefined
    : options.invalidMessage ?? options.fileName ?? undefined);
  button.onclick = () => {
    if (!options.disabled) input.click();
  };
  input.onchange = () => {
    const files = Array.from(input.files ?? []);
    input.value = '';
    select(files);
  };
  function update(next: FileControlSettings) {
    options = next;
    root.className = ['ui-file-picker', dropZone && 'ui-drop-zone', next.className].filter(Boolean).join(' ');
    if (dropZone) root.toggleAttribute('data-compact', !!next.compact);
    const directory = next.selectionMode === 'directory';
    if (!next.dropEnabled || next.disabled || directory) setDragDepth(0);
    input.accept = directory ? '' : next.accept ?? '';
    input.multiple = directory || next.selectionMode === 'multiple';
    input.toggleAttribute('webkitdirectory', directory);
    button.disabled = input.disabled = !!next.disabled;
    label.className = 'ui-file-picker__name' + (next.fileName ? '' : ' ui-file-picker__name--empty');
    label.textContent = next.fileName || (next.emptyLabel ?? (directory ? 'No folder selected' : 'No file selected'));
    tooltip.update();
    button.setAttribute('aria-label', next.ariaLabel + ': ' + label.textContent);
    if (description) {
      description.textContent = next.description ?? '';
      description.hidden = !next.description;
      if (next.description) button.setAttribute('aria-description', next.description);
      else button.removeAttribute('aria-description');
    }
    if (next.invalid || next.invalidMessage) button.setAttribute('aria-invalid', 'true');
    else button.removeAttribute('aria-invalid');
    action.textContent = next.buttonLabel ?? 'Browse';
  }
  update(initial);
  return {
    update,
    dispose() {
      root.ondragenter = root.ondragover = root.ondragleave = root.ondrop = null;
      tooltip.dispose();
      input.remove();
      button.remove();
    },
  };
}
export function attachFilePicker(root: HTMLElement, settings: FileInputSettings) {
  return attachFileControl(root, settings);
}

export function attachDropZone(root: HTMLElement, settings: DropZoneSettings) {
  const configure = (value: DropZoneSettings) => ({
    emptyLabel: 'Drop files here',
    buttonLabel: 'Choose files',
    ...value,
    dropEnabled: true,
  });
  const control = attachFileControl(root, configure(settings), true);
  return { update: (next: DropZoneSettings) => control.update(configure(next)), dispose: control.dispose };
}

export function createDropZone(host: HTMLElement, settings: DropZoneSettings) {
  return mountElement(host, 'span', attachDropZone, settings);
}

export function createFileInput(host: HTMLElement, settings: FileInputSettings) {
  return mountElement(host, 'span', attachFilePicker, settings);
}
export const createFilePicker = createFileInput;
