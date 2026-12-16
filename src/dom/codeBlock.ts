/** Builds code blocks with language selection, highlighting, and copy controls. */

import { ControllableValue, LatestRequest } from '@fae-suite/core/state';
import { createDomId } from '@fae-suite/core';
import { readSlideTiming } from '@fae-suite/core/motion';
import { attachScrollArea } from './scrollArea';
import { mountElement } from './control';
import { createComboBox } from './comboBox';
import { createTabSelector } from './tabSelector';
import { localeBinding } from './dialog/shell';
import { createIcon } from './icon';
import { attachCopyableLabel } from './copyableLabel';
import { attachActionButton } from './actionButton';
import { renderCodeLines } from './codeLines';
import type { CodeBlockSettings, CodeFile, CodeSnippet, CodeTokens } from './codeBlockTypes';
export type * from './codeBlockTypes';

type View = NonNullable<CodeBlockSettings['view']>;
type Group = { value?: string; listeners: Set<(value: string) => void> };
const groups = new WeakMap<Document, Map<string, Group>>();

export function attachCodeBlock(root: HTMLElement, initial: CodeBlockSettings) {
  const doc = root.ownerDocument;
  function el<K extends keyof HTMLElementTagNameMap>(tag: K, part: string) {
    const node = doc.createElement(tag);
    node.className = 'ui-code-block__' + part;
    return node;
  }
  const header = el('div', 'header'), views = el('div', 'views'), codePanel = el('div', 'code-panel');
  const name = el('span', 'name'), icon = el('span', 'icon'), title = el('span', 'title');
  const groupChooser = el('div', 'groups');
  const chooser = el('div', 'chooser'), tools = el('div', 'tools');
  const footer = el('div', 'footer');
  const scrollFrame = el('div', 'scroll-frame'), pre = el('pre', 'viewport'), code = doc.createElement('code');
  const previewHost = el('div', 'preview'), status = el('span', 'sr');
  const manualFrame = el('div', 'manual-frame'), manualCopy = el('textarea', 'manual');
  pre.id = createDomId('ui-code');
  codePanel.id = pre.id + '-code';
  previewHost.id = pre.id + '-preview';
  pre.tabIndex = 0;
  status.setAttribute('role', 'status');
  manualCopy.readOnly = true;
  manualFrame.hidden = true;
  let stopManualScroll: (() => void) | undefined;
  manualCopy.onblur = closeManualCopy;
  let settings = initial, t = (key: string) => key;
  let selected = initial.defaultFile, previewing = false;
  const currentView = new ControllableValue<View>(initial.defaultView ?? 'code');
  const selectedGroup = new ControllableValue(initial.defaultGroup);
  const expandedState = new ControllableValue(false);
  let displayedGroup: string | undefined;
  const selectedFiles = new Map<string, string>();
  let snippet: CodeSnippet = { code: '' }, language = '', filename: string | undefined;
  const highlighting = new LatestRequest(doc.defaultView!.AbortController);
  let tokens: CodeTokens | undefined, disposeLines: (() => void) | undefined;
  let menu: ReturnType<typeof createComboBox> | undefined, tabs: ReturnType<typeof createTabSelector> | undefined;
  let viewTabs: ReturnType<typeof createTabSelector> | undefined;
  let groupTabs: ReturnType<typeof createTabSelector> | undefined;
  let previewMount: CodeBlockSettings['preview'], stopPreview: void | (() => void);
  let iconView: ReturnType<typeof createIcon> | undefined, group: Group | undefined, groupKey: string | undefined;
  let previousHighlight: CodeBlockSettings['highlight'];
  let lastLines: readonly unknown[] | undefined;
  let heightOverflow = false, clippedLines = false;
  let geometry: ResizeObserver | undefined;
  let paintedExpanded: boolean | undefined;
  let sizeAnimation: Animation | undefined;
  let deferLineLimit = false;
  const copy = el('button', 'action'), expand = el('button', 'expand');
  expand.setAttribute('aria-controls', pre.id);
  const expanded = () => expandedState.value;
  function toggleExpanded() {
    const next = !expanded();
    if (expandedState.set(next)) paint();
    settings.onExpandedChange?.(next);
  }
  const expandControl = attachActionButton(expand, 'expand', {}, true, 'down');
  name.append(icon, title);
  tools.append(copy);
  header.append(name, chooser, tools);
  footer.append(expand);
  pre.append(code);
  scrollFrame.append(pre);
  manualFrame.append(manualCopy);
  codePanel.append(groupChooser, header, scrollFrame, footer, status, manualFrame);
  root.append(views, codePanel, previewHost);
  const clipboard = attachCopyableLabel(copy, {});
  const stopScroll = attachScrollArea(scrollFrame, pre, {
    observeContent: true, measureOnMount: false, visibility: 'always',
  });

  function activeGroup() {
    return settings.fileGroups?.find(item => item.value === selectedGroup.value) ?? settings.fileGroups?.[0];
  }
  function files() { return activeGroup()?.files ?? settings.files ?? []; }
  function selectFile(value: string, broadcast: boolean) {
    const file = files().find(item => item.name === value);
    if (!file || file.name === filename) return;
    const controlled = settings.activeFile !== undefined;
    if (!controlled) {
      selected = file.name;
      const category = activeGroup();
      if (category) selectedFiles.set(category.value, file.name);
    }
    settings.onFileChange?.(value);
    if (controlled) return;
    paint();
    if (broadcast && group) {
      group.value = file.groupValue ?? file.name;
      for (const listener of group.listeners) if (listener !== receive) listener(group.value);
    }
  }
  function receive(value: string) {
    const file = files().find(item => (item.groupValue ?? item.name) === value);
    if (file) selectFile(file.name, false);
  }
  function leaveGroup() {
    group?.listeners.delete(receive);
    if (group && !group.listeners.size && groupKey) groups.get(doc)?.delete(groupKey);
    group = undefined;
  }
  function bindGroup(key?: string) {
    if (key === groupKey) return;
    leaveGroup();
    groupKey = key;
    if (!key) return;
    const map = groups.get(doc) ?? new Map<string, Group>();
    groups.set(doc, map);
    group = map.get(key) ?? { listeners: new Set() };
    map.set(key, group);
    group.listeners.add(receive);
    if (group.value) selected = files().find(file => (file.groupValue ?? file.name) === group!.value)?.name ?? selected;
  }

  function viewControl(tabbed: boolean) {
    const show = tabbed && !!settings.preview && (settings.view === undefined || !!settings.onViewChange);
    views.hidden = !show;
    if (!show) {
      if (!viewTabs) return;
      viewTabs.dispose();
      viewTabs = undefined;
      for (const panel of [codePanel, previewHost]) {
        panel.removeAttribute('role');
        panel.removeAttribute('aria-labelledby');
      }
      previewHost.removeAttribute('tabindex');
      return;
    }
    if (!viewTabs) {
      for (const panel of [codePanel, previewHost]) {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', panel.id + '-tab');
      }
      previewHost.tabIndex = 0;
    }
    const options = {
      ariaLabel: t('Code block view'), localeScope: settings.localeScope,
      value: previewing ? 'preview' : 'code',
      options: [
        { value: 'preview', label: t('Preview'), id: previewHost.id + '-tab', ariaControls: previewHost.id },
        { value: 'code', label: t('Code'), id: codePanel.id + '-tab', ariaControls: codePanel.id },
      ],
      onChange(value: string) {
        const next: View = value === 'preview' ? 'preview' : 'code';
        if (next === (previewing ? 'preview' : 'code')) return;
        if (currentView.set(next)) paint();
        settings.onViewChange?.(next);
      },
    };
    if (viewTabs) viewTabs.update(options);
    else viewTabs = createTabSelector(views, options);
  }

  function fileControl(file?: CodeFile) {
    const multiple = !!file && files().length > 1;
    const asTabs = multiple && settings.fileSelector === 'tabs';
    const asMenu = multiple && !asTabs;
    if (!asMenu) { menu?.dispose(); menu = undefined; }
    if (!asTabs) { tabs?.dispose(); tabs = undefined; }
    chooser.hidden = !multiple || previewing;
    if (!multiple) return;
    const options = {
      options: files().map(item => ({ label: item.name, value: item.name, ariaControls: pre.id })),
      value: file!.name, ariaLabel: t('Source file'), localeScope: settings.localeScope,
      onChange: (value: string) => selectFile(value, true),
    };
    if (asMenu) {
      const props = { ...options, t, triggerMinWidth: 0, triggerHeight: 'var(--ui-control-height-compact)',
        triggerPadding: 'var(--ui-control-padding-x)', triggerGap: 'var(--popup-padding)', showSearch: 'auto' as const };
      if (menu) menu.update(props); else menu = createComboBox(chooser, props);
    } else {
      const props = { ...options, appearance: 'line' as const };
      if (tabs) tabs.update(props); else tabs = createTabSelector(chooser, props);
    }
  }

  function groupControl(value?: string) {
    const categories = settings.fileGroups ?? [];
    groupChooser.hidden = categories.length < 2;
    if (groupChooser.hidden) {
      groupTabs?.dispose();
      groupTabs = undefined;
      return;
    }
    const props = {
      ariaLabel: settings.groupLabel ?? t('Source variant'), localeScope: settings.localeScope,
      value: value ?? categories[0].value, keyboardActivation: 'manual' as const,
      options: categories.map(item => ({ value: item.value, label: item.label, ariaControls: pre.id })),
      onChange(next: string) {
        if (next === value) return;
        if (selectedGroup.set(next)) paint();
        settings.onGroupChange?.(next);
      },
    };
    if (groupTabs) groupTabs.update(props);
    else groupTabs = createTabSelector(groupChooser, props);
  }

  function copyText() {
    if (snippet.copyText !== undefined) return snippet.copyText;
    const removed = new Set(snippet.marks?.filter(mark => mark.diff === 'remove').map(mark => mark.line));
    return removed.size ? snippet.code.split(/\r?\n/).filter((_, i) => !removed.has(i + 1)).join(snippet.code.includes('\r\n') ? '\r\n' : '\n') : snippet.code;
  }
  function selectForCopy() {
    manualFrame.hidden = false;
    manualCopy.value = copyText();
    stopManualScroll ??= attachScrollArea(manualFrame, manualCopy, { axis: 'y', visibility: 'always' });
    manualCopy.focus();
    manualCopy.select();
    status.textContent = t('Code selected for copying');
  }
  function closeManualCopy() {
    manualFrame.hidden = true;
    stopManualScroll?.();
    stopManualScroll = undefined;
  }
  function lineLimit() {
    const n = Math.trunc(settings.collapseAfter ?? 0);
    return n > 0 ? n : undefined;
  }
  function lineCutoff(value: string, limit: number | undefined) {
    if (limit === undefined) return;
    let offset = -1;
    for (let index = 0; index < limit; index++) {
      offset = value.indexOf('\n', offset + 1);
      if (offset === -1) return;
    }
    return value[offset - 1] === '\r' ? offset - 1 : offset;
  }
  function updateExpand() {
    if (!sizeAnimation && settings.maxHeight !== undefined && !expanded() && pre.clientHeight)
      heightOverflow = pre.scrollHeight > pre.clientHeight + 1;
    const available = !!sizeAnimation || clippedLines || (settings.maxHeight !== undefined && (heightOverflow || expanded()));
    expand.hidden = !available || (settings.expanded !== undefined && !settings.onExpandedChange);
    footer.hidden = expand.hidden;
    expandControl.update({
      active: expanded(), label: t(expanded() ? 'Collapse' : 'Expand'),
      className: 'ui-code-block__expand', onClick: toggleExpanded,
    });
  }
  function scrollBounds() {
    const height = settings.maxHeight;
    pre.style.setProperty('--_code-block-max-height', typeof height === 'number' ? height + 'px' : height ?? '');
    root.toggleAttribute('data-expanded', expanded());
    if (height === undefined) {
      geometry?.disconnect();
      geometry = undefined;
    } else if (!geometry) {
      const Observer = doc.defaultView?.ResizeObserver;
      if (Observer) {
        geometry = new Observer(updateExpand);
        geometry.observe(pre);
        geometry.observe(code);
      }
    }
  }
  function lines() {
    const limit = expanded() || deferLineLimit ? undefined : lineLimit();
    const inputs = [snippet.code, snippet.marks, tokens, settings.lineNumbers, limit, t];
    if (lastLines && inputs.every((input, i) => input === lastLines![i])) return;
    lastLines = inputs;
    disposeLines?.();
    disposeLines = renderCodeLines(code, snippet, tokens, settings.lineNumbers, limit, t);
  }
  function cancelSizeAnimation() {
    sizeAnimation?.cancel();
    sizeAnimation = undefined;
    deferLineLimit = false;
  }
  function animateSize(from: number, timing: ReturnType<typeof readSlideTiming>, tail?: HTMLElement, plainCutoff?: number) {
    const keepScroll = pre.scrollTop;
    // Measure the collapsed layout while keeping the outgoing lines available for the animation.
    const plain = plainCutoff === undefined ? null : code.firstChild as Text | null;
    const source = plain?.data ?? '';
    if (plain) plain.data = source.slice(0, plainCutoff) + '\u200b';
    tail?.setAttribute('data-collapse-tail', '');
    const target = pre.offsetHeight;
    tail?.removeAttribute('data-collapse-tail');
    if (plain) plain.data = source;
    if (!target || from === target) {
      deferLineLimit = false;
      if (tail || plain) lines();
      return;
    }
    const frame = (height: number) => ({ blockSize: height + 'px', maxBlockSize: 'none' });
    const animation = pre.animate([frame(from), frame(target)], { ...timing, fill: 'both' });
    sizeAnimation = animation;
    pre.scrollTop = keepScroll;
    animation.onfinish = () => {
      if (sizeAnimation !== animation) return;
      cancelSizeAnimation();
      lines();
      updateExpand();
    };
  }
  function highlight(source: CodeSnippet, syntax: string) {
    highlighting.cancel();
    tokens = source.tokens;
    status.textContent = '';
    closeManualCopy();
    if (tokens || !syntax || !source.code || settings.highlight === false) return;
    const custom = settings.highlight;
    const signal = highlighting.begin();
    async function run() {
      await Promise.resolve();
      if (signal.aborted) return;
      try {
        const builtIn = custom ? undefined : /^(bash|sh|zsh)$/i.test(syntax)
          ? await import('./shellHighlight') : await import('./codeHighlight');
        if (signal.aborted) return;
        const result = custom ? await custom(source.code, syntax, signal)
          : builtIn?.highlightCode(doc, source.code, syntax);
        if (signal.aborted || !result) return;
        tokens = result;
        if (!previewing) {
          lines();
          updateExpand();
        }
      } catch (error) {
        if (!signal.aborted) settings.onHighlightError?.(error);
      } finally {
        highlighting.finish(signal);
      }
    }
    const Observer = doc.defaultView?.IntersectionObserver;
    if (custom || !Observer) return void run();
    const observer = new Observer(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      stop();
      void run();
    }, { rootMargin: '48px' });
    function stop() {
      observer.disconnect();
      signal.removeEventListener('abort', stop);
    }
    signal.addEventListener('abort', stop, { once: true });
    observer.observe(pre);
  }
  function paint() {
    const wasPreviewing = previewing;
    const category = activeGroup();
    const list = files();
    const selection = category ? selectedFiles.get(category.value) ?? category.defaultFile ?? settings.defaultFile : selected;
    const file = list.find(item => item.name === (settings.activeFile ?? selection)) ?? list[0];
    const source: CodeSnippet = file ?? { ...settings, code: settings.files || category ? '' : settings.code ?? '' };
    const syntax = source.language ?? file?.name.split('.').pop()?.toLowerCase() ?? '';
    if (filename !== file?.name || displayedGroup !== category?.value) {
      pre.scrollTop = pre.scrollLeft = 0;
    }
    displayedGroup = category?.value;
    const changed = filename !== file?.name || snippet.code !== source.code || snippet.tokens !== source.tokens ||
      language !== syntax || previousHighlight !== settings.highlight;
    filename = file?.name;
    if (file) {
      selected = file.name;
      if (category) selectedFiles.set(category.value, file.name);
    }
    snippet = source;
    language = syntax;
    previousHighlight = settings.highlight;
    if (changed) highlight(source, syntax);
    const placement = settings.preview ? settings.previewPlacement ?? 'tabs' : 'tabs';
    const tabbed = placement === 'tabs';
    previewing = tabbed && currentView.value === 'preview' && !!settings.preview;
    const showPreview = !!settings.preview && (!tabbed || previewing);
    root.className = ['ui-code-block', settings.className].filter(Boolean).join(' ');
    root.dataset.frame = settings.frame ?? 'code';
    root.dataset.previewPlacement = placement;
    root.toggleAttribute('data-wrap', !!settings.wrap);
    const previewFirst = placement === 'top' || placement === 'start';
    if (previewFirst && previewHost.nextSibling !== codePanel) codePanel.before(previewHost);
    if (!previewFirst && codePanel.nextSibling !== previewHost) codePanel.after(previewHost);
    viewControl(tabbed);
    groupControl(category?.value);
    fileControl(file);
    const label = settings.title ?? (chooser.hidden ? filename : undefined) ?? '';
    const repeatsFilename = !chooser.hidden && list.some(item => item.name === label);
    title.hidden = !label || repeatsFilename;
    title.textContent = title.hidden ? '' : label;
    icon.hidden = !settings.icon;
    if (settings.icon) {
      if (iconView) iconView.update({ name: settings.icon }); else iconView = createIcon(icon, { name: settings.icon });
    } else { iconView?.dispose(); iconView = undefined; }
    name.hidden = title.hidden && icon.hidden;
    const value = copyText();
    copy.hidden = settings.copy === false || previewing || !value;
    tools.hidden = copy.hidden;
    header.hidden = name.hidden && chooser.hidden;
    const toolsHost = header.hidden ? scrollFrame : header;
    if (tools.parentElement !== toolsHost) toolsHost.append(tools);
    clipboard.update({ value, className: 'ui-code-block__action', content: '', ariaLabel: t('Copy'),
      tooltip: t('Copy'), onCopyError: selectForCopy, t });
    manualCopy.setAttribute('aria-label', t('Code selected for copying'));
    pre.setAttribute('aria-label', filename ?? (label || t('Source code')));
    codePanel.hidden = previewing;
    previewHost.hidden = !showPreview;
    const limit = lineLimit();
    const cutoff = lineCutoff(snippet.code, limit);
    clippedLines = cutoff !== undefined;
    const open = expanded();
    const toggled = paintedExpanded !== undefined && paintedExpanded !== open;
    const timing = toggled && !changed && !previewing && !wasPreviewing && typeof pre.animate === 'function'
      ? readSlideTiming(pre, '--ui-disclosure-duration') : undefined;
    const from = timing?.duration ? pre.offsetHeight : 0;
    if (toggled || changed || previewing) cancelSizeAnimation();
    paintedExpanded = open;
    const tail = from && !open && clippedLines && limit !== undefined
      ? code.children[limit] as HTMLElement | undefined : undefined;
    const plainCutoff = from && !open && code.hasAttribute('data-plain') ? cutoff : undefined;
    if (tail || plainCutoff !== undefined) deferLineLimit = true;
    scrollBounds();
    const mount = showPreview ? settings.preview : undefined;
    if (mount !== previewMount) {
      stopPreview?.();
      stopPreview = undefined;
      previewHost.replaceChildren();
      previewMount = mount;
      if (mount) stopPreview = mount(previewHost);
    }
    if ((settings.files || category) && !list.length) {
      disposeLines?.();
      disposeLines = undefined;
      lastLines = undefined;
      code.textContent = t('No files.');
    } else if (!previewing) lines();
    if (from && timing) animateSize(from, timing, tail, plainCutoff);
    updateExpand();
  }
  const locale = localeBinding<CodeBlockSettings>(translate => { t = translate; paint(); });
  function update(next: CodeBlockSettings) {
    selectedGroup.sync(next.activeGroup);
    expandedState.sync(next.expanded);
    currentView.sync(next.view);
    if (settings.fileGroups !== next.fileGroups && selectedFiles.size) {
      const currentGroups = new Set(next.fileGroups?.map(category => category.value));
      for (const category of selectedFiles.keys()) if (!currentGroups.has(category)) selectedFiles.delete(category);
    }
    settings = next;
    bindGroup(next.syncKey);
    locale.update(next);
  }
  update(initial);
  return { update, dispose() {
    highlighting.cancel();
    disposeLines?.();
    stopPreview?.();
    menu?.dispose();
    tabs?.dispose();
    viewTabs?.dispose();
    groupTabs?.dispose();
    stopScroll();
    closeManualCopy();
    geometry?.disconnect();
    cancelSizeAnimation();
    iconView?.dispose();
    clipboard.dispose();
    expandControl.dispose();
    leaveGroup();
    locale.dispose();
    root.replaceChildren();
  } };
}

export function createCodeBlock(host: HTMLElement, settings: CodeBlockSettings) {
  return mountElement(host, 'div', attachCodeBlock, settings);
}

