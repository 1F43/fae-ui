/** Checks that locale provider uses English by default and for invalid or unsupported locales. */

import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider, createTranslator, messages, resolveLocale, supportedLanguages, useLocale } from '..';
import { Dialog } from '../../overlays/Dialog';

function ReadLocale() {
  const { locale, language, t } = useLocale();
  return <output>{locale}|{language}|{t('Close')}</output>;
}

describe('localization', () => {
  it('uses English by default and for invalid or unsupported locales', () => {
    for (const input of [undefined, '', 'ja-JP', 'not a locale']) {
      expect(resolveLocale(input)).toEqual({ locale: 'en', language: 'en' });
    }
    expect(resolveLocale('fr_ca')).toEqual({ locale: 'fr-CA', language: 'fr' });
    expect(resolveLocale('de-DE')).toEqual({ locale: 'de-DE', language: 'de' });
    expect(resolveLocale('zh_CN')).toEqual({ locale: 'zh-CN', language: 'zh' });
    expect(createTranslator('zh')('Close')).toBe('关闭');
    render(<ReadLocale />);
    expect(screen.getByRole('status')).toHaveTextContent('en|en|Close');
  });

  it('bundles complete catalogs with matching interpolation parameters', () => {
    const parameters = (value: string) => [...value.matchAll(/\{([^{}]+)\}/g)].map(match => match[1]).sort();
    for (const language of supportedLanguages) {
      expect(Object.keys(messages[language]).sort()).toEqual(Object.keys(messages.en).sort());
      for (const [key, value] of Object.entries(messages[language])) {
        expect(value, `${language}: ${key}`).toBeTruthy();
        expect(parameters(value!), `${language}: ${key}`).toEqual(parameters(key));
      }
    }
  });

  it('honors overrides and interpolates fallback messages without recursive substitution', () => {
    const t = createTranslator('fr', { Close: 'Quitter', 'Hello {name}': 'Bonjour {name}' });
    expect(t('Close')).toBe('Quitter');
    expect(t('Hello {name}', { name: '{name}' })).toBe('Bonjour {name}');
    expect(t('Missing {count}', { count: 3 })).toBe('Missing 3');
    expect(t('toString')).toBe('toString');
    expect(createTranslator('unknown')('Close')).toBe('Close');
  });

  it('updates portal controls when the app changes language without remounting content', () => {
    const close = vi.fn();
    const content = <Dialog title="App title" onClose={close}><input aria-label="App input" defaultValue="draft" /></Dialog>;
    const view = render(<LocaleProvider locale="fr-CA">{content}</LocaleProvider>);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'unsaved' } });
    expect(screen.getByRole('button', { name: 'Fermer' })).toBeInTheDocument();
    view.rerender(<LocaleProvider locale="de">{content}</LocaleProvider>);
    expect(screen.getByRole('button', { name: 'Schließen' })).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBe(input);
    expect(input).toHaveValue('unsaved');
    fireEvent.click(screen.getByRole('button', { name: 'Schließen' }));
    expect(close).toHaveBeenCalledOnce();
  });

  it('isolates provider instances and inherits locale in nested providers', () => {
    render(<>
      <section aria-label="French"><LocaleProvider locale="fr"><LocaleProvider><ReadLocale /></LocaleProvider></LocaleProvider></section>
      <section aria-label="Spanish"><LocaleProvider locale="es"><ReadLocale /></LocaleProvider></section>
    </>);
    expect(within(screen.getByRole('region', { name: 'French' })).getByRole('status')).toHaveTextContent('fr|fr|Fermer');
    expect(within(screen.getByRole('region', { name: 'Spanish' })).getByRole('status')).toHaveTextContent('es|es|Cerrar');
  });
});
