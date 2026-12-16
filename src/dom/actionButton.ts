/** Manages click actions for action button. */

import { AddIcon, FavoriteIcon } from './icons/controls';
import { VisibilityIcon } from './icons/actions';
import { renderIcon } from './renderIcon';
import { shape } from './iconTree';
import { createDropdownChevron, setChevronOpen } from './dropdownChevron';
import { mountElement } from './control';
import { attachTooltip } from './tooltip';

export type ButtonKind = 'accordion' | 'expand' | 'add' | 'hamburger' | 'visibility' | 'favorite' | 'surface' | 'toolbar' | 'toggle' | 'standard';
export interface ActionButtonSettings {
  active?: boolean;
  label?: string;
  tooltip?: string;
  className?: string;
  disabled?: boolean;
  iconSize?: number;
  customIcon?: boolean;
  type?: 'button' | 'submit' | 'reset';
  content?: string | Node;
  onClick?(event: MouseEvent): void;
}
const classes: Record<ButtonKind, string> = {
  accordion: 'app-accordion-toggle',
  expand: 'app-toolbar-toggle app-expand-toggle',
  add: 'app-toolbar-toggle app-expand-toggle app-square-add-button',
  hamburger: 'app-hamburger-button',
  visibility: 'app-compact-icon-button app-visibility-toggle',
  favorite: 'favorite-toggle-button',
  surface: 'app-surface-icon-button',
  toolbar: 'app-toolbar-button',
  toggle: 'app-toolbar-button app-toggle-button',
  standard: 'ui-standard-button',
};
function actionIcon(doc: Document, kind: ButtonKind) {
  if (kind === 'add') return renderIcon(doc, AddIcon());
  if (kind === 'favorite') return renderIcon(doc, FavoriteIcon({ size: 'var(--icon-size-large)' }));
  if (kind === 'visibility') return renderIcon(doc, VisibilityIcon({ hidden: true }));
  if (kind === 'hamburger') return renderIcon(doc, shape('svg', {
    className: 'app-hamburger-button__icon', viewBox: '0 0 24 24', 'aria-hidden': 'true',
    stroke: 'currentColor', strokeWidth: '2', fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round',
  }, shape('path', { d: 'M4 12h16M4 6h16M4 18h16' })));
}
export function consumeSurfaceAction(event: { preventDefault(): void; stopPropagation(): void }) {
  event.preventDefault();
  event.stopPropagation();
}
export function attachActionButton(
  root: HTMLButtonElement,
  kind: ButtonKind,
  initial: ActionButtonSettings,
  nativeEvents = true,
  disclosureDirection: Parameters<typeof createDropdownChevron>[1] = 'right',
) {
  const doc = root.ownerDocument;
  const disclosure = kind === 'accordion' || kind === 'expand';
  const chevron = disclosure ? createDropdownChevron(doc, disclosureDirection) : undefined;
  const svg = actionIcon(doc, kind);
  const slash = kind === 'visibility' ? svg?.lastElementChild : undefined;
  let options = initial,
    content: Node | undefined;
  let tooltip: ReturnType<typeof attachTooltip> | undefined;
  function click(event: MouseEvent) {
    if (kind === 'surface') consumeSurfaceAction(event);
    if (!options.disabled) options.onClick?.(event);
  }
  if (nativeEvents) {
    root.addEventListener('click', click);
    if (kind === 'surface') root.addEventListener('mousedown', consumeSurfaceAction);
  }
  function update(next: ActionButtonSettings) {
    options = next;
    root.type = next.type ?? 'button';
    root.disabled = !!next.disabled;
    const open = !!next.active;
    const iconExpand = kind === 'expand' && !next.customIcon && next.content == null;
    const iconAccordion = kind === 'accordion' && nativeEvents && next.content == null;
    root.className = [
      iconExpand ? classes.accordion : classes[kind],
      (iconExpand || iconAccordion) && 'app-accordion-toggle--icon',
      open &&
        (['accordion', 'expand', 'add'].includes(kind) ? 'is-open' : kind === 'favorite' ? 'is-favorite' : ''),
      next.className,
    ]
      .filter(Boolean)
      .join(' ');
    if (next.label !== undefined) root.setAttribute('aria-label', next.label);
    else root.removeAttribute('aria-label');
    if (disclosure) root.setAttribute('aria-expanded', String(open));
    if (kind === 'toggle' || (['toolbar', 'standard'].includes(kind) && next.active !== undefined) || ['add', 'visibility', 'favorite'].includes(kind)) root.setAttribute('aria-pressed', String(open));
    else if (kind === 'toolbar' || kind === 'standard') root.removeAttribute('aria-pressed');
    if (chevron) {
      if (next.customIcon || (kind === 'expand' && next.content != null)) chevron.remove();
      else {
        setChevronOpen(chevron, open);
        if (chevron.parentNode !== root) root.prepend(chevron);
      }
    }
    if (svg && !next.customIcon) {
      if (slash) {
        const size = next.iconSize === undefined ? 'var(--visibility-icon-size, var(--action-icon-size))' : next.iconSize + 'px';
        svg.style.width = svg.style.height = size;
        if (!open && !slash.parentNode) svg.append(slash);
        else if (open) slash.remove();
      }
      if (kind === 'favorite') svg.classList.toggle('favorite-toggle-icon--filled', open);
      if (svg.parentNode !== root) root.prepend(svg);
    } else svg?.remove();
    if (next.content !== undefined) {
      if (typeof next.content === 'string') {
        if (content?.nodeType !== 3) {
          content?.parentNode?.removeChild(content);
          content = doc.createTextNode(next.content);
          root.append(content);
        } else content.textContent = next.content;
      } else if (content !== next.content) {
        content?.parentNode?.removeChild(content);
        content = next.content;
        root.append(content);
      }
    } else if (content) {
      content.parentNode?.removeChild(content);
      content = undefined;
    }
    if (!tooltip && (next.tooltip || kind === 'favorite')) {
      tooltip = attachTooltip(root, () => options.tooltip ?? (kind === 'favorite' ? options.label : undefined));
    }
    tooltip?.update();
  }
  update(initial);
  return {
    update,
    dispose() {
      root.removeEventListener('click', click);
      root.removeEventListener('mousedown', consumeSurfaceAction);
      tooltip?.dispose();
      svg?.remove();
      chevron?.remove();
      content?.parentNode?.removeChild(content);
    },
  };
}
export function createActionButton(host: HTMLElement, settings: ActionButtonSettings & { kind: ButtonKind }) {
  const root = host.ownerDocument.createElement('button');
  host.append(root);
  let kind = settings.kind,
    view = attachActionButton(root, kind, settings);
  return {
    update(next: typeof settings) {
      if (kind !== next.kind) {
        view.dispose();
        kind = next.kind;
        view = attachActionButton(root, kind, next);
      } else view.update(next);
    },
    dispose() {
      view.dispose();
      root.remove();
    },
  };
}

function action(kind: ButtonKind) {
  return (host: HTMLElement, options: ActionButtonSettings) =>
    mountElement(host, 'button', (button, next) => attachActionButton(button, kind, next), options);
}
export const createAccordionToggle = action('accordion');
export const createExpandToggleButton = action('expand');
export const createSquareAddButton = action('add');
export const createHamburgerButton = action('hamburger');
export const createVisibilityToggleButton = action('visibility');
export const createFavoriteToggleButton = action('favorite');
export const createSurfaceIconButton = action('surface');

export const createToolbarButton = action('toolbar');
export const createToggleButton = action('toggle');
