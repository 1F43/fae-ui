/** Checks that code block renders highlighted code as text and copies the active file without visual annotations. */

import { fireEvent, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { createCodeBlock, fromTwoslash, parseCodeNotation, type CodeBlockSettings } from '..';

const host = document.createElement('div');
const views: ReturnType<typeof createCodeBlock>[] = [];
function setup(settings: CodeBlockSettings) {
  document.body.append(host);
  const view = createCodeBlock(host, settings);
  views.push(view);
  return view;
}
afterEach(() => {
  views.splice(0).forEach(view => view.dispose());
  host.remove();
  vi.unstubAllGlobals();
});

it('renders highlighted code as text and copies the active file without visual annotations', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', Object.assign(Object.create(window.navigator), { clipboard: { writeText } }));
  const settings: CodeBlockSettings = { files: [
    { name: 'before.ts', code: 'const old = 0;' },
    { name: 'after.ts', code: 'old\nconst value = "<img>";\nreturn value;', marks: [
      { line: 1, diff: 'remove' }, { line: 2, highlight: true, diff: 'add', words: ['value'] },
    ] },
  ], fileSelector: 'tabs', lineNumbers: 10, wrap: true, collapseAfter: 2 };
  const view = setup(settings);
  const page = within(host);
  expect(host.querySelector('pre')).toHaveClass('ui-scroll-viewport');
  expect(host.querySelector('.ui-code-block__scroll-frame')).toHaveAttribute('data-scroll-visibility', 'always');
  expect(host.querySelectorAll('.ui-code-block__scroll-frame > .ui-overlay-thumb')).toHaveLength(2);
  expect(page.queryByRole('tab', { name: 'Preview' })).toBeNull();
  fireEvent.click(page.getByRole('tab', { name: 'after.ts' }));
  await waitFor(() => expect(host.querySelector('.hljs-keyword')).toHaveTextContent('const'));
  expect(host.querySelector('mark')).toHaveTextContent('value');
  expect(host.querySelector('img')).toBeNull();
  expect(host.querySelectorAll('.ui-code-block__line')).toHaveLength(2);
  expect(page.getAllByRole('button')).toEqual([
    page.getByRole('button', { name: 'Copy' }),
    page.getByRole('button', { name: 'Expand', exact: true }),
  ]);
  expect(page.getByRole('button', { name: 'Copy' }).querySelector('svg')).not.toBeNull();
  view.update({ ...settings, expanded: true });
  expect(host.querySelectorAll('.ui-code-block__line')).toHaveLength(3);
  fireEvent.click(page.getByRole('button', { name: 'Copy' }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith('const value = "<img>";\nreturn value;'));
});

it('uses the same scroll area for the manual copy selection and releases it on blur', async () => {
  const writeText = vi.fn().mockRejectedValue(new Error('Clipboard access denied'));
  vi.stubGlobal('navigator', Object.assign(Object.create(window.navigator), { clipboard: { writeText } }));
  setup({ code: 'one\ntwo\nthree' });
  const page = within(host);
  fireEvent.click(page.getByRole('button', { name: 'Copy', exact: true }));
  const field = await page.findByRole('textbox', { name: 'Code selected for copying' }) as HTMLTextAreaElement;
  expect(field).toHaveClass('ui-scroll-viewport');
  expect(field.selectionEnd).toBe(field.value.length);
  expect(field.parentElement?.querySelector('[data-scroll-thumb]')).toBeInTheDocument();
  field.blur();
  expect(field.parentElement).toHaveAttribute('hidden');
  expect(field.parentElement?.querySelector('[data-scroll-thumb]')).toBeNull();
});

it('overlays Copy for a single snippet and moves it back when a file selector appears', () => {
  const view = setup({ code: 'const count = 1;' });
  const page = within(host);
  const copy = page.getByRole('button', { name: 'Copy' });
  const header = host.querySelector('.ui-code-block__header');
  const scrollFrame = host.querySelector('.ui-code-block__scroll-frame');
  expect(scrollFrame).toContainElement(copy);
  expect(header).toHaveAttribute('hidden');

  view.update({ title: 'Example', code: 'const count = 1;' });
  expect(header).toContainElement(copy);
  expect(header).not.toHaveAttribute('hidden');

  view.update({ files: [
    { name: 'one.ts', code: 'const count = 1;' },
    { name: 'two.ts', code: 'const count = 2;' },
  ] });
  expect(header).toContainElement(copy);
  expect(header).not.toHaveAttribute('hidden');

  view.update({ code: 'const count = 3;', copy: false });
  expect(header).toHaveAttribute('hidden');
  expect(page.queryByRole('button', { name: 'Copy' })).toBeNull();
});

it('mounts preview on request, disposes it when disabled, and ignores late highlighter results', async () => {
  const stop = vi.fn();
  const preview = vi.fn((host: HTMLElement) => { host.textContent = 'Example output'; return stop; });
  const onViewChange = vi.fn();
  let signal!: AbortSignal;
  let resolve!: (value: [[{ content: string; color: string }]]) => void;
  const settings: CodeBlockSettings = {
    code: 'one', language: 'custom', highlight: (_, __, abort) => new Promise(done => { signal = abort; resolve = done; }),
    preview, view: 'code', onViewChange,
  };
  const view = setup(settings);
  await Promise.resolve();
  expect(within(host).getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Preview', 'Code']);
  fireEvent.click(within(host).getByRole('tab', { name: 'Preview' }));
  expect(onViewChange).toHaveBeenCalledWith('preview');
  expect(preview).not.toHaveBeenCalled();
  view.update({ ...settings, view: 'preview' });
  expect(within(host).getByRole('tabpanel', { name: 'Preview' })).toHaveTextContent('Example output');
  view.update({ code: 'two', preview: false });
  expect(signal.aborted).toBe(true);
  resolve([[{ content: 'one', color: 'red' }]]);
  await Promise.resolve();
  expect(host.querySelector('code')).toHaveTextContent('two');
  expect(stop).toHaveBeenCalledOnce();
  expect(within(host).queryByText('Example output')).toBeNull();
});

it('synchronizes corresponding alternatives by value across blocks with different filenames', () => {
  for (const base of ['entry', 'utils']) setup({ fileSelector: 'tabs', syncKey: 'syntax', highlight: false,
    files: ['js', 'ts'].map(groupValue => ({ groupValue, name: base + '.' + groupValue, code: groupValue })),
  });
  fireEvent.click(within(host).getByRole('tab', { name: 'entry.ts' }));
  expect(within(host).getByRole('tab', { name: 'utils.ts' })).toHaveAttribute('aria-selected', 'true');
});

it('keeps each source group’s file selection when switching groups', () => {
  const onGroupChange = vi.fn();
  setup({ fileSelector: 'tabs', groupLabel: 'Framework', onGroupChange, fileGroups: [
    { value: 'ts', label: 'TypeScript', files: [{ name: 'index.ts', code: 'plain' }, { name: 'shared.ts', code: 'shared' }] },
    { value: 'react', label: 'React', files: [{ name: 'App.tsx', code: 'react' }, { name: 'shared.ts', code: 'shared' }] },
  ] });
  const page = within(host);
  fireEvent.click(page.getByRole('tab', { name: 'shared.ts' }));
  fireEvent.click(page.getByRole('tab', { name: 'React' }));
  expect(onGroupChange).toHaveBeenCalledWith('react');
  expect(page.queryByRole('tab', { name: 'index.ts' })).toBeNull();
  expect(page.getByRole('tab', { name: 'App.tsx' })).toHaveAttribute('aria-selected', 'true');
  fireEvent.click(page.getByRole('tab', { name: 'TypeScript' }));
  expect(page.getByRole('tab', { name: 'shared.ts' })).toHaveAttribute('aria-selected', 'true');
});

it('expands clipped source and lays out a persistent preview beside it', () => {
  const mount = vi.fn((host: HTMLElement) => { host.textContent = 'Rendered output'; });
  const onExpandedChange = vi.fn();
  const settings: CodeBlockSettings = {
    code: 'one\ntwo\nthree', lineNumbers: true, collapseAfter: 2, preview: mount, previewPlacement: 'end', onExpandedChange,
  };
  const view = setup(settings);
  const page = within(host);
  expect(page.getByText('Rendered output')).toBeVisible();
  expect(page.queryByText('three')).toBeNull();
  const expand = page.getByRole('button', { name: 'Expand', exact: true });
  expect(host.querySelector('.ui-code-block__scroll-frame')?.nextElementSibling).toContainElement(expand);
  expect(expand.textContent).toBe('');
  expect(expand.querySelector('.app-dropdown-chevron')).toHaveAttribute('data-direction', 'down');
  fireEvent.click(expand);
  expect(expand).toHaveAttribute('aria-expanded', 'true');
  expect(page.getByText('three')).toBeVisible();
  expect(onExpandedChange).toHaveBeenCalledWith(true);
  view.update({ ...settings, previewPlacement: 'start' });
  expect(page.getByText('Rendered output')).toBeVisible();
  expect(mount).toHaveBeenCalledOnce();
  fireEvent.click(page.getByRole('button', { name: 'Collapse', exact: true }));
  expect(page.queryByText('three')).toBeNull();
  expect(onExpandedChange).toHaveBeenLastCalledWith(false);
});

it('removes author directives and attaches type information to the matching token range', () => {
  const sample = parseCodeNotation('// [!code word:answer]\r\nconst answer = 42; // [!code highlight]');
  expect(sample.code).toBe('const answer = 42;');
  expect(sample.marks).toEqual([{ line: 1, highlight: true, words: ['answer'] }]);
  const typed = fromTwoslash({ code: sample.code, nodes: [
    { type: 'hover', text: 'const answer: 42', line: 0, character: 6, length: 6 },
  ] });
  setup({ ...typed, marks: sample.marks });
  const hint = host.querySelector<HTMLElement>('.ui-code-block__hint')!;
  expect(hint).toHaveTextContent('answer');
  hint.focus();
  expect(within(document.body).getByRole('tooltip')).toHaveTextContent('const answer: 42');
});

