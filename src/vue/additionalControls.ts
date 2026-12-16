/** Provides menu bar, navigation menu, and password input for additional controls. */

import {
  createMenuBar,
  createNavigationMenu,
  createPasswordInput,
  createOneTimePassword,
  createMultiToggle,
  createContextMenuRegion,
  createSeparator,
} from '../dom/controls';
import { settingsComponent } from './settingsComponent';

export const MenuBar = settingsComponent('MenuBar', createMenuBar);
export const NavigationMenu = settingsComponent('NavigationMenu', createNavigationMenu);
export const PasswordInput = settingsComponent('PasswordInput', createPasswordInput);
export const OneTimePassword = settingsComponent('OneTimePassword', createOneTimePassword);
export const MultiToggle = settingsComponent('MultiToggle', createMultiToggle);
export const ContextMenuRegion = settingsComponent('ContextMenuRegion', createContextMenuRegion);
export const Separator = settingsComponent('Separator', createSeparator);
