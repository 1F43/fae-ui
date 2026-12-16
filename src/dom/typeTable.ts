/** Provides keywords, type tokens, and type code for type table. */

import { createGlobalFilter } from '../utils/globalFilter';

export interface TypeTableRow {
  property: string;
  type: string;
  description: string;
  defaultValue?: string;
  required?: boolean;
}

export interface TypeTableSettings {
  rows: readonly TypeTableRow[];
  globalFilter?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  emptyMessage?: string;
}

const keywords = new Set([
  'any', 'bigint', 'boolean', 'extends', 'false', 'in', 'infer', 'keyof', 'never', 'new', 'null',
  'number', 'object', 'readonly', 'string', 'symbol', 'this', 'true', 'typeof', 'undefined', 'unknown', 'void',
]);
const typeTokens = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[\w$]+|=>|[|&?<>]/g;

function typeCode(doc: Document, value: string) {
  const code = doc.createElement('code');
  code.className = 'ui-type-table__type';
  let offset = 0;
  for (const match of value.matchAll(typeTokens)) {
    const token = match[0];
    const kind = keywords.has(token) ? 'keyword'
      : /^["']/.test(token) ? 'string'
      : /^[A-Z]/.test(token) ? 'identifier'
      : /^[a-z_$]/.test(token) ? undefined : 'symbol';
    if (!kind) continue;
    if (match.index > offset) code.append(value.slice(offset, match.index));
    const span = doc.createElement('span');
    span.className = 'ui-type-table__' + kind;
    span.textContent = token;
    code.append(span);
    offset = match.index + token.length;
  }
  if (offset < value.length) code.append(value.slice(offset));
  return code;
}

function prepareTable(table: HTMLTableElement) {
  const doc = table.ownerDocument;
  if (!table.parentElement?.classList.contains('ui-type-table-frame')) {
    const frame = doc.createElement('div');
    frame.className = 'ui-type-table-frame';
    table.before(frame);
    frame.append(table);
  }
  table.classList.add('ui-type-table', 'data-grid-table');
  table.setAttribute('role', 'table');
  const header = table.tHead?.rows[0];
  if (!header) return;
  table.tHead!.setAttribute('role', 'rowgroup');
  header.setAttribute('role', 'row');
  header.classList.add('data-grid-table-header');
  for (const cell of header.cells) {
    cell.scope = 'col';
    cell.setAttribute('role', 'columnheader');
    cell.classList.add('data-grid-table-heading');
    cell.classList.toggle('has-separator', cell.cellIndex < header.cells.length - 1);
    if (cell.firstElementChild?.classList.contains('data-grid-table-heading-content')) continue;
    const label = doc.createElement('span');
    label.className = 'data-grid-table-heading-content';
    label.append(...cell.childNodes);
    cell.append(label);
  }
}

export function attachTypeTable(table: HTMLTableElement) {
  const doc = table.ownerDocument;
  prepareTable(table);
  for (const body of table.tBodies) {
    body.setAttribute('role', 'rowgroup');
    for (const row of body.rows) {
      row.setAttribute('role', 'row');
      const name = row.cells[0];
      if (name) {
        name.setAttribute('role', 'rowheader');
        if (!name.querySelector('code')) {
          const code = doc.createElement('code');
          code.append(...name.childNodes);
          name.append(code);
        }
      }
      const cell = row.cells[1];
      if (!cell || cell.querySelector('a, .ui-type-table__type')) continue;
      cell.replaceChildren(typeCode(doc, cell.textContent.trim()));
    }
  }
}

type TypeTableInput = TypeTableSettings | readonly TypeTableRow[];

export function createTypeTable(host: HTMLElement, initial: TypeTableInput) {
  const doc = host.ownerDocument;
  const table = doc.createElement('table');
  const header = table.createTHead().insertRow();
  for (const title of ['Property', 'Type', 'Description']) {
    const cell = doc.createElement('th');
    cell.textContent = title;
    header.append(cell);
  }
  const body = table.createTBody();
  body.setAttribute('role', 'rowgroup');
  prepareTable(table);
  const frame = table.parentElement!;
  const locale = doc.documentElement.lang || 'en';

  function update(input: TypeTableInput) {
    const settings: TypeTableSettings = 'rows' in input ? input : { rows: input };
    const { rows, globalFilter, ariaLabel, ariaLabelledBy } = settings;
    if (ariaLabel) table.setAttribute('aria-label', ariaLabel);
    else table.removeAttribute('aria-label');
    if (ariaLabelledBy) table.setAttribute('aria-labelledby', ariaLabelledBy);
    else table.removeAttribute('aria-labelledby');
    const matches = createGlobalFilter(globalFilter, locale);
    const fragment = doc.createDocumentFragment();
    for (const entry of rows) {
      const { property, type, description, defaultValue } = entry;
      if (matches && ![property, type, description, defaultValue].some(matches)) continue;
      const row = doc.createElement('tr');
      row.setAttribute('role', 'row');
      const name = doc.createElement('th');
      name.scope = 'row';
      name.setAttribute('role', 'rowheader');
      name.appendChild(doc.createElement('code')).textContent = property;
      if (entry.required) {
        const required = name.appendChild(doc.createElement('div'));
        required.className = 'ui-type-table__required';
        required.textContent = 'Required';
      }
      row.append(name);
      const signature = row.insertCell();
      signature.setAttribute('role', 'cell');
      signature.append(typeCode(doc, type));
      if (defaultValue !== undefined) {
        const fallback = signature.appendChild(doc.createElement('div'));
        fallback.className = 'ui-type-table__default';
        fallback.append('Default ', typeCode(doc, defaultValue));
      }
      const details = row.insertCell();
      details.setAttribute('role', 'cell');
      details.textContent = description;
      fragment.append(row);
    }
    if (!fragment.firstChild) {
      const row = fragment.appendChild(doc.createElement('tr'));
      row.setAttribute('role', 'row');
      const empty = row.insertCell();
      empty.colSpan = header.cells.length;
      empty.setAttribute('role', 'cell');
      empty.className = 'ui-type-table__empty';
      empty.textContent = settings.emptyMessage ?? (matches ? 'No matching properties.' : 'No properties.');
    }
    body.replaceChildren(fragment);
  }

  update(initial);
  host.append(frame);
  return { element: table, update, dispose: () => frame.remove() };
}
