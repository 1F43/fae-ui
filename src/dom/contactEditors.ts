/** Manages value changes for contact editors. */

import { mountElement } from './control';
import { attachValidationTooltip } from './validationTooltip';
import { createComboBox, type ComboBoxSettings } from './comboBox';
import { resolveLocale } from '../localization/locale';

const REGION_CODES =
  'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(
    ' ',
  );
const EMAIL_ATOM = String.raw`[a-zA-Z0-9!#$%&'*+\/=?^_\x60\{\|\}~\-]+`;
const DOMAIN_LABEL = '[a-zA-Z0-9](?:[a-zA-Z0-9\\-]{0,61}[a-zA-Z0-9])?';
const EMAIL_PATTERN = `${EMAIL_ATOM}(?:\\.${EMAIL_ATOM})*@(?:${DOMAIN_LABEL}\\.)+${DOMAIN_LABEL}`;
const PHONE_PATTERN = String.raw`(?=(?:\D*\d){7,15}\D*$)\+?(?:[0-9]|\([0-9]+\))(?:[0-9]|\([0-9]+\)|[ \-](?=[0-9\(]))*`;
const PHONE_DRAFT = /^\+?[0-9 ()-]*$/;
const emailFormat = new RegExp('^(?:' + EMAIL_PATTERN + ')$', 'u');
const phoneFormat = new RegExp('^(?:' + PHONE_PATTERN + ')$', 'u');

export function isValidEmail(value: string) {
  return emailFormat.test(value.trim());
}

export function isValidPhone(value: string) {
  return phoneFormat.test(value);
}

export interface CountrySelectorSettings {
  value: string;
  onChange: (value: string) => void;
  locale?: string;
  valueFormat?: 'name' | 'code';
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
  allowEmpty?: boolean;
  emptyLabel?: string;
  showSearch?: ComboBoxSettings['showSearch'];
}

export interface ContactInputSettings {
  value: string;
  onChange(value: string): void;
  className?: string;
  autoComplete?: string;
  inputMode?: string;
  maxLength?: number;
  disabled?: boolean;
  name?: string;
  required?: boolean;
  ariaLabel?: string;
  placeholder?: string;
}
function attachContactInput(field: HTMLInputElement, initial: ContactInputSettings, phone: boolean) {
  const validation = attachValidationTooltip(field);
  let options = initial;
  let lastInput: string | undefined;
  let draft = initial.value;
  function notify() {
    const value = field.value;
    if (field.disabled || (phone && !PHONE_DRAFT.test(value))) { field.value = draft; return; }
    draft = value;
    options.onChange(value);
  }
  const input = () => {
    notify();
    lastInput = field.value;
  };
  const change = () => {
    if (lastInput !== field.value) notify();
    lastInput = undefined;
  };
  field.addEventListener('input', input);
  field.addEventListener('change', change);
  function update(next: ContactInputSettings) {
    options = next;
    draft = next.value;
    field.type = phone ? 'tel' : 'email';
    field.pattern = phone ? PHONE_PATTERN : EMAIL_PATTERN;
    field.className = ((phone ? 'phone-input ' : 'email-input ') + (next.className ?? '')).trim();
    field.inputMode = next.inputMode ?? field.type;
    field.setAttribute('autocomplete', next.autoComplete ?? field.type);
    field.maxLength = next.maxLength ?? (phone ? 32 : 320);
    field.disabled = !!next.disabled;
    field.required = !!next.required;
    if (next.name === undefined) field.removeAttribute('name');
    else field.name = next.name;
    if (next.ariaLabel !== undefined) field.setAttribute('aria-label', next.ariaLabel);
    if (next.placeholder !== undefined) field.placeholder = next.placeholder;
    if (field.value !== next.value) field.value = next.value;
    validation.update();
  }
  update(initial);
  return {
    update,
    dispose() {
      validation.dispose();
      field.removeEventListener('input', input);
      field.removeEventListener('change', change);
    },
  };
}
export const attachEmailInput = (input: HTMLInputElement, settings: ContactInputSettings) =>
  attachContactInput(input, settings, false);
export const attachPhoneInput = (input: HTMLInputElement, settings: ContactInputSettings) =>
  attachContactInput(input, settings, true);
export const createEmailInput = (host: HTMLElement, settings: ContactInputSettings) =>
  mountElement(host, 'input', attachEmailInput, settings);
export const createPhoneInput = (host: HTMLElement, settings: ContactInputSettings) =>
  mountElement(host, 'input', attachPhoneInput, settings);

export function createCountrySelector(host: HTMLElement, initial: CountrySelectorSettings) {
  let previousLocale: string | undefined, previousFormat: string | undefined;
  let countries: { value: string; label: string }[] = [];
  function settings(next: CountrySelectorSettings): ComboBoxSettings {
    const { locale } = resolveLocale(next.locale);
    if (previousLocale !== locale || previousFormat !== next.valueFormat) {
      previousLocale = locale;
      previousFormat = next.valueFormat;
      const english = new Intl.DisplayNames(['en'], { type: 'region' });
      const localized = new Intl.DisplayNames([locale], { type: 'region' });
      countries = REGION_CODES.map((code) => ({
        value: next.valueFormat === 'code' ? code : (english.of(code) ?? code),
        label: localized.of(code) ?? code,
      })).sort((a, b) => a.label.localeCompare(b.label, locale));
    }
    let options = countries;
    if (next.value && !countries.some((option) => option.value === next.value))
      options = [{ value: next.value, label: next.value }, ...options];
    if (next.allowEmpty) options = [{ value: '', label: next.emptyLabel ?? '—' }, ...options];
    return { ...next, options, triggerWidth: '100%', locale };
  }
  const combo = createComboBox(host, settings(initial));
  return {
    update(next: CountrySelectorSettings) {
      combo.update(settings(next));
    },
    dispose: combo.dispose,
  };
}
