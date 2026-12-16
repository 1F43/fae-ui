/** Defines the UI component entry points consumed by package build scripts. */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { posix as path, relative } from 'node:path';
import ts from 'typescript';

const groups = [
  ['AccordionGroup AccordionToggle Collapse', 'Accordion Collapse DisclosureMotion'],
  ['Dialog DialogCloseButton DialogHeader DialogHeaderActionButton ConfirmationDialog TextInputDialog Sheet', 'Dialog ScrollArea PanelButton WorkspaceControls CollectionControls'],
  ['Autocomplete MultiSelect CountrySelector FilterSelector FilterToolbar', '../combo-box CollectionControls CredentialInputs TagInput FilterChips'],
  ['CheckboxGroup', 'Checkbox CollectionControls'],
  ['TokenField TagGroup TagInput', 'CollectionControls AdditionalControls TagInput WorkspaceControls ScrollArea'],
  ['Menu MenuBar ContextMenu ContextMenuRegion CommandMenu SplitButton SplitToggle', '@fae-suite/core/menu MenuLayout ContextMenu CollectionControls AdditionalControls Dialog ScrollArea SearchInput ToolbarButton DropdownChevron'],
  ['ToolbarDropdown ToolFlyout ToolFlyoutController', 'ToolbarButton ToolbarDropdown ToolbarPanel ToolbarFlyout ToolFlyout CompactToolFlyout ScrollArea DropdownChevron Flyout'],
  ['NavigationMenu SidebarNavigation HamburgerMenu', 'NavigationMenus NavigationItems NavigationRail HamburgerButton ScrollArea Collapse'],
  ['ColorPicker ColorPickerPopover', 'ColorPicker Slider NumberInput Flyout ScrollArea'],
  ['TextField TextArea Form PasswordInput OneTimePassword PhoneInput EmailInput', 'WorkspaceControls CredentialInputs CollectionControls ScrollArea Tooltip'],
  ['DatePicker TimePicker DateTimePicker', '../temporal-picker'],
  ['RangeSlider', 'Slider'],
  ['TabSelector', '../tabs'],
  ['ModeSelector MultiToggle SegmentedToggle', 'ModeToggle ChoiceToggle SelectionIndicator ButtonGroup'],
  ['FileInput', 'FilePicker DropZone AdditionalControls'],
  ['Meter ProgressList', 'ProgressBar CollectionControls ScrollArea'],
  ['PreviewTrigger Link', 'CollectionControls'],
  ['ScrollContainer', 'ScrollArea'],
  ['ToastQueue', 'Toast'],
  ['TooltipProvider ValidationTooltip', 'Tooltip'],
  ['PanelHintMessage', 'HintMessage'],
  ['ImageCropper ImageComparison', 'Image Slider'],
  ['ActionButton StandardButton', 'PanelButton AdditionalControls'],
];
function stylesheet(name, slug) {
  const sheets = new Set(['../base']);
  if (existsSync('dist/styles/' + name + '.css')) sheets.add(name);
  if (name.endsWith('Button')) for (const sheet of ['ToolbarButton', 'Tooltip', 'AdditionalControls']) sheets.add(sheet);
  for (const [names, css] of groups) if (names.split(' ').includes(name))
    for (const sheet of css.split(' ')) sheets.add(sheet);
  const imports = Array.from(sheets, sheet => {
    const file = /^[.@]/.test(sheet) ? sheet : '../styles/' + sheet;
    if (!file.startsWith('@') && !existsSync('dist/entries/' + file + '.css')) throw Error(file);
    return "@import '" + file + ".css';\n";
  });
  writeFileSync('dist/entries/' + slug + '.css', imports.join(''));
}

export function components(program, entries) {
  const checker = program.getTypeChecker();
  const styles = new Set();
  mkdirSync('dist/entries', { recursive: true });
  for (const adapter of ['', 'react', 'vue', 'angular', 'element']) {
    const mod = program.getSourceFile(path.join('src', adapter, 'index.ts'));
    const symbols = checker.getExportsOfModule(checker.getSymbolAtLocation(mod));
    const controls = new Map();
    const modules = new Map();
    for (const symbol of symbols) {
      const value = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      if (!(value.flags & ts.SymbolFlags.Value)) continue;
      const name = symbol.name;
      const declaration = value.valueDeclaration?.getSourceFile();
      if (declaration && !declaration.isDeclarationFile && checker.getExportsOfModule(checker.getSymbolAtLocation(declaration)).some(s => s.name === name)) {
        const file = relative('src', declaration.fileName).replaceAll('\\', '/');
        modules.set(name, 'dist/' + file.replace(/\.tsx?$/, '.js'));
      }
      const match = adapter === 'element' ? /^define([A-Z]\w*)$/ : adapter ? /^([A-Z][a-zA-Z0-9]*)$/ : /^(?:create|attach|open|show)([A-Z]\w*)$/;
      const control = name.match(match)?.[1];
      if (!control || control === 'Translator') continue;
      if (!controls.has(control)) controls.set(control, []);
      controls.get(control).push(name);
      if (name === 'openContextMenu') controls.get(control).push('commandMenuEntries');
      if (name === 'createDropdownChevron') controls.get(control).push('setChevronOpen');
    }
    for (const [control, names] of controls) {
      const slug = control === 'ApplicationTabControl' ? 'application-tabs' : control.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
      const key = path.join(slug, adapter);
      if (!styles.has(slug) && !entries['./' + slug + '.css']) stylesheet(control, slug);
      styles.add(slug);
      if (entries['./' + key]) continue;
      const file = 'dist/entries/' + key;
      const browser = 'dist/browser/entries/' + key;
      const source = entries[adapter ? './' + adapter : '.'].import;
      const types = symbols.filter(s => s.name.startsWith(control) && /(?:Props|Options|Settings|Handle|Controller|Event)$/.test(s.name)
        && !names.includes(s.name)).map(s => 'type ' + s.name);
      const reexport = (list, from = source) => 'export { ' + list.join(', ') + ' } from "' + path.relative(path.dirname(file), from) + '";\n';
      mkdirSync(path.dirname(file), { recursive: true });
      mkdirSync(path.dirname(browser), { recursive: true });
      const angular = 'dist/angular/' + control + '.js';
      const runtime = adapter === 'angular' && existsSync(angular) ? reexport(names, angular)
        : names.map(name => reexport([name], modules.get(name))).join('');
      writeFileSync(file + '.js', runtime);
      writeFileSync(file + '.d.ts', reexport([...names, ...types]));
      const css = entries['./' + slug + '.css'] ?? 'dist/entries/' + slug + '.css';
      writeFileSync(browser + '.js', 'import "' + path.relative(path.dirname(browser), css) + '";\nexport * from "' +
        path.relative(path.dirname(browser), file) + '.js";\n');
    }
  }
}
