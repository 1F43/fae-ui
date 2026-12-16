/** Wraps layout, grouping, and progress controls for Vue. */

import {
  createBreadcrumbs, createButtonGroup, createCard, createCollapse, createProgressBar, createSection,
  type BreadcrumbsSettings, type ButtonGroupSettings, type CardSettings,
  type CollapseSettings, type ProgressBarSettings, type SectionSettings,
} from '../dom/controls';
import { settingsComponent } from './settingsComponent';

export const Breadcrumbs = settingsComponent<BreadcrumbsSettings>('Breadcrumbs', createBreadcrumbs);
export const ButtonGroup = settingsComponent<ButtonGroupSettings>('ButtonGroup', createButtonGroup);
export const Card = settingsComponent<CardSettings>('Card', createCard);
export const Collapse = settingsComponent<CollapseSettings>('Collapse', createCollapse);
export const ProgressBar = settingsComponent<ProgressBarSettings>('ProgressBar', createProgressBar);
export const Section = settingsComponent<SectionSettings>('Section', createSection);
