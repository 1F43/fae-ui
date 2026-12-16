/** Defines the public tab settings, grouping, and actions shared by the tab view and adapters. */

import type { MenuItem } from '@fae-suite/core/menu';
import type { Translator } from '../../localization/locale';
import type { ApplicationTabArrangement } from './arrangement';
import type { ApplicationTabGrouping } from './groups';

export type { ApplicationTabArrangement } from './arrangement';
export type { ApplicationTabGroup, ApplicationTabGrouping } from './groups';

export interface ApplicationTabDefinition {
  id: string;
  label: string;
  disabled?: boolean;
  groupId?: string;
}
export type Predicate<T> = boolean | ((tab: T) => boolean);
export interface ApplicationTabActions {
  beginRename(): void;
  close(): void;
  moveToNewWindow(): void;
}
export interface ApplicationTabPopupActions {
  readonly open: boolean;
  setOpen(open: boolean): void;
  close(): void;
}
export interface ApplicationTabPopupSettings {
  open?: boolean;
  onOpenChange?(open: boolean): void;
  renderTrigger(actions: ApplicationTabPopupActions): Node;
  renderPopup(actions: ApplicationTabPopupActions): Node;
}
export interface ApplicationTabsSettings<T extends ApplicationTabDefinition = ApplicationTabDefinition>
  extends ApplicationTabArrangement, ApplicationTabGrouping<T> {
  tabs: readonly T[];
  activeTabId: string;
  onActivate(tab: T): void;
  minimumTabCount?: number;
  canRename?: Predicate<T>;
  canClose?: Predicate<T>;
  canMoveToNewWindow?: Predicate<T>;
  onRename?(tab: T, title: string): void;
  onRequestClose?(tab: T): void | Promise<void>;
  onCloseError?(tab: T, error: unknown): void;
  onMoveToNewWindow?(tab: T): void;
  onReorder?(source: string, target: string): void;
  getContextMenuItems?(tab: T, actions: ApplicationTabActions): readonly MenuItem[];
  openMenu?(event: MouseEvent, tab: T, actions: ApplicationTabActions, defaults: readonly MenuItem[]): void;
  renderPanel?(tab: T, active: boolean): Node | string;
  renderTabAdornment?(tab: T): Node | string | null;
  addPopupControl?: ApplicationTabPopupSettings;
  addTrigger?: Node;
  addPopup?: Node;
  keepPanelsMounted?: boolean;
  ariaLabel?: string;
  className?: string;
  tabListClassName?: string;
  tabClassName?: string | ((tab: T, active: boolean) => string);
  panelClassName?: string;
  configureRenameInput?(input: HTMLInputElement): void;
  labels?: Partial<Record<'rename' | 'close' | 'moveToNewWindow', string>>;
  t?: Translator;
}
