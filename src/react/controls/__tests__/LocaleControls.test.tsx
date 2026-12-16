/** Checks that locale controls localizes search and removal actions, with explicit label overrides. */

import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../../localization';
import { SearchInput } from '../SearchInput';
import { TagInput, MultiSelect } from '../workspace';
import { CountrySelector } from '../ContactEditors';
import { NumberInput } from '../NumberInput';
import { DatePicker, TimePicker } from '../TemporalPicker';
import { formatUserDate, formatUserDateTime, formatUserTime, usesTwelveHourClock } from '../../../utils/formatting/timeFormat';

describe('control locale integration', () => {
  it('localizes search and removal actions, with explicit label overrides', () => {
    const fields = (clearLabel?: string) => <LocaleProvider locale="fr">
      <SearchInput defaultValue="Paris" clearable clearLabel={clearLabel} />
      <TagInput label="Tags" value={['News']} onChange={vi.fn()} />
      <MultiSelect label="City" value={['par']} options={[{ value: 'par', label: 'Paris' }]} onChange={vi.fn()} />
    </LocaleProvider>;
    const { rerender } = render(fields());
    expect(screen.getByRole('button', { name: 'Effacer la recherche' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Retirer News' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Retirer Paris' })).toBeVisible();
    rerender(fields('Reset'));
    expect(screen.getByRole('button', { name: 'Reset' })).toBeVisible();
  });

  it('accepts French decimal commas while callbacks and rerendered drafts remain neutral', () => {
    const onChange = vi.fn();
    const onTextChange = vi.fn();
    const view = (locale: string, value: string | number, draft = false) => <LocaleProvider locale={locale}>
      <NumberInput ariaLabel="Amount" value={value} onChange={onChange} onTextChange={draft ? onTextChange : undefined} />
    </LocaleProvider>;
    const { rerender } = render(view('fr-FR', 12.5));
    const input = screen.getByRole('spinbutton', { name: 'Amount' });
    expect(input).toHaveValue('12,5');
    expect(input).toHaveAttribute('lang', 'fr-FR');
    fireEvent.change(input, { target: { value: '13,75' } });
    expect(onChange).toHaveBeenLastCalledWith(13.75);
    fireEvent.change(input, { target: { value: '14.25' } });
    expect(onChange).toHaveBeenLastCalledWith(14.25);
    rerender(view('fr-FR', '13.', true));
    expect(input).toHaveValue('13,');
    fireEvent.change(input, { target: { value: '13,7' } });
    expect(onTextChange).toHaveBeenLastCalledWith('13.7');
    rerender(view('en-US', '13.7', true));
    expect(input).toHaveValue('13.7');
    expect(input).toHaveAttribute('lang', 'en-US');
    expect(onTextChange).toHaveBeenCalledTimes(1);
  });

  it('inherits country locale, prioritizes canonicalized overrides, and falls back to English', () => {
    const onChange = vi.fn();
    const view = (locale?: string) => <LocaleProvider locale="fr-FR">
      <CountrySelector value="DE" valueFormat="code" onChange={onChange} locale={locale} />
    </LocaleProvider>;
    const { rerender } = render(view());
    expect(screen.getByRole('button')).toHaveTextContent('Allemagne');
    rerender(view('es_es'));
    expect(screen.getByRole('button')).toHaveTextContent('Alemania');
    rerender(view('unsupported'));
    expect(screen.getByRole('button')).toHaveTextContent('Germany');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('updates calendar headings and offsets together without resetting the open month or selection', () => {
    const onChange = vi.fn();
    const view = (locale: string) => <LocaleProvider locale={locale}>
      <DatePicker value="2024-09-15" onChange={onChange} />
    </LocaleProvider>;
    const { rerender } = render(view('en-US'));
    fireEvent.click(screen.getByRole('button', { name: 'Choose date' }));
    const calendar = () => screen.getByRole('dialog').querySelector('.app-temporal-picker-calendar')!;
    expect(calendar().children[0]).toHaveTextContent('S');
    expect(calendar().children[7]).toHaveTextContent('1');
    rerender(view('fr-FR'));
    expect(calendar().children[0]).toHaveTextContent('L');
    expect(calendar().children[7]).toBeEmptyDOMElement();
    expect(calendar().children[13]).toHaveTextContent('1');
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: formatUserDate('2024-09-15', false, 'fr-FR') })).toHaveClass('is-selected');
    fireEvent.click(screen.getByRole('button', { name: 'Mois suivant' }));
    rerender(view('en-GB'));
    expect(calendar().children[0]).toHaveTextContent('M');
    expect(calendar().children[8]).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Oct' })).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('updates regional clock presentation while preserving explicit labels and neutral values', () => {
    const onChange = vi.fn();
    const view = (locale: string) => <LocaleProvider locale={locale}>
      <TimePicker ariaLabel="Appointment" value="13:45" onChange={onChange} />
    </LocaleProvider>;
    const { rerender } = render(view('en-US'));
    fireEvent.click(screen.getByRole('button', { name: 'Appointment' }));
    expect(screen.getByRole('spinbutton', { name: 'Time hour' })).toHaveValue('1');
    rerender(view('de-DE'));
    expect(screen.getByRole('dialog', { name: 'Appointment' })).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Uhrzeit Stunde' })).toHaveValue('13');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('uses explicit regional formatting with English fallback and the existing local timezone', () => {
    const date = new Date(2024, 8, 15, 13, 45);
    expect(formatUserDate(date)).toBe(date.toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' }));
    expect(formatUserTime(date, false, 'de-DE')).toBe(date.toLocaleTimeString('de-DE', { hour: 'numeric', minute: '2-digit' }));
    expect(formatUserDateTime(date, true, true, 'fr-CA')).toBe(`${formatUserDate(date, true, 'fr-CA')} ${formatUserTime(date, true, 'fr-CA')}`);
    expect(formatUserDate(date, false, 'invalid')).toBe(formatUserDate(date));
    expect(usesTwelveHourClock('en-US')).toBe(true);
    expect(usesTwelveHourClock('en-GB')).toBe(false);
  });
});
