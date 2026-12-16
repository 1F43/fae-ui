/** Mounts the browser contact editors in React and forwards on change and disabled. */

import { forwardRef, useImperativeHandle, type InputHTMLAttributes } from 'react';
import { useLocale } from '../localization';
import { useNativeControl } from './useNativeControl';
import {
  attachEmailInput,
  attachPhoneInput,
  createCountrySelector,
  type ContactInputSettings,
  type CountrySelectorSettings,
} from '../../dom/contactEditors';
export { isValidEmail, isValidPhone } from '../../dom/contactEditors';

type ContactInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> & {
  value: string;
  onChange: (value: string) => void;
};

function contact(attach: typeof attachEmailInput) {
  return forwardRef<HTMLInputElement, ContactInputProps>(function ContactInput(
    { value, onChange, className, autoComplete, inputMode, maxLength, ...props },
    forwarded,
  ) {
    const ref = useNativeControl<HTMLInputElement, ContactInputSettings>(attach, {
      value,
      onChange,
      className,
      autoComplete,
      inputMode,
      maxLength,
      disabled: props.disabled,
      name: props.name,
      required: props.required,
    });
    useImperativeHandle(forwarded, () => ref.current!, [ref]);
    return <input {...props} ref={ref} />;
  });
}
export const EmailInput = contact(attachEmailInput);
export const PhoneInput = contact(attachPhoneInput);

export type CountrySelectorProps = CountrySelectorSettings;
export function CountrySelector(props: CountrySelectorProps) {
  const { locale } = useLocale();
  const ref = useNativeControl(createCountrySelector, { ...props, locale: props.locale ?? locale });
  return <span ref={ref} style={{ display: 'contents' }} />;
}
