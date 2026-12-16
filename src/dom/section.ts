/** Provides header, heading, and actions for section. */

import { ControllableValue } from '@fae-suite/core/state';
import { createDomId } from '@fae-suite/core';
import { createIcon, type IconName } from './icon';
import { createCollapse, type CollapseSettings } from './collapse';
import { setSurfaceElevation, type SurfaceElevation } from './surfaceElevation';
import { mountElement } from './control';
import { createDropdownChevron, setChevronOpen } from './dropdownChevron';
import { content, type SurfaceContent } from './surfaces';

export interface SectionSettings extends Pick<CollapseSettings, 'content' | 'animate' | 'keepMounted' | 'className'> {
  title: string;
  subtitle?: SurfaceContent;
  icon?: IconName;
  actions?: SurfaceContent;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  elevation?: SurfaceElevation;
  collapsible?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  disabled?: boolean;
  onOpenChange?(open: boolean): void;
}

export function createSection(host: HTMLElement, initial: SectionSettings, onMountedChange?: (mounted: boolean) => void) {
  return mountElement(host, 'section', (root, settings) => {
    const doc = root.ownerDocument;
    const id = createDomId('ui-section');
    root.setAttribute('aria-labelledby', id);
    const header = root.appendChild(doc.createElement('header'));
    const heading = header.appendChild(doc.createElement('div'));
    const actions = header.appendChild(doc.createElement('div'));
    const body = root.appendChild(doc.createElement('div'));
    const summary = doc.createElement('span');
    const title = summary.appendChild(doc.createElement('span'));
    const subtitle = summary.appendChild(doc.createElement('span'));
    const iconSlot = doc.createElement('span');
    const button = doc.createElement('button');
    const chevron = createDropdownChevron(doc, 'right');
    header.className = 'ui-section-header';
    heading.className = 'ui-section-heading';
    actions.className = 'ui-section-actions';
    body.className = 'ui-section-body';
    summary.className = 'ui-section-summary';
    subtitle.className = 'ui-section-subtitle';
    iconSlot.className = 'ui-section-icon';
    heading.id = id;
    heading.setAttribute('role', 'heading');
    button.type = 'button';
    button.className = 'ui-section-toggle';
    button.setAttribute('aria-controls', id + '-body');
    let options = settings;
    const state = new ControllableValue(options.open ?? options.defaultOpen ?? true);
    let icon: ReturnType<typeof createIcon> | undefined;
    let previousIcon: IconName | undefined;
    const isOpen = () => !options.collapsible || state.value;
    const bodySettings = (): CollapseSettings => ({
      id: id + '-body', open: isOpen(), content: options.content,
      keepMounted: options.keepMounted, animate: options.animate, className: 'ui-section-collapse',
    });
    const collapse = createCollapse(body, bodySettings(), onMountedChange);

    function update(next: SectionSettings) {
      state.sync(next.open);
      options = next;
      root.className = ['ui-section', next.className].filter(Boolean).join(' ');
      setSurfaceElevation(root, next.elevation);
      heading.setAttribute('aria-level', String(next.headingLevel ?? 2));
      title.textContent = next.title;
      content(subtitle, next.subtitle);
      subtitle.hidden = next.subtitle === undefined;
      content(actions, next.actions);
      actions.hidden = next.actions === undefined;
      if (previousIcon !== next.icon) {
        icon?.dispose();
        icon = next.icon ? createIcon(iconSlot, { name: next.icon }) : undefined;
        previousIcon = next.icon;
      }
      if (next.collapsible) {
        if (!heading.contains(button)) heading.replaceChildren(button);
        if (!button.contains(summary) || (next.icon && !button.contains(iconSlot))) {
          button.replaceChildren(chevron, ...(next.icon ? [iconSlot] : []), summary);
        }
        button.disabled = !!next.disabled;
        button.setAttribute('aria-expanded', String(isOpen()));
        setChevronOpen(chevron, isOpen());
      } else if (button.parentNode || !heading.contains(summary) || (next.icon && !heading.contains(iconSlot))) {
        heading.replaceChildren(...(next.icon ? [iconSlot] : []), summary);
      }
      if (!next.icon) iconSlot.remove();
      if (!isOpen() && body.contains(doc.activeElement)) button.focus({ preventScroll: true });
      collapse.update(bodySettings());
    }

    button.onclick = () => {
      const open = !isOpen();
      if (state.set(open)) update(options);
      options.onOpenChange?.(open);
    };
    update(settings);
    return {
      update,
      dispose() {
        icon?.dispose();
        collapse.dispose();
      },
    };
  }, initial);
}
