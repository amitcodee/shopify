'use client';

import { useRef } from 'react';
import { FieldShell, useField } from './form';
import { buttonClass, inputClass } from './ui';

/** Letters and digits that cannot be mistaken for each other (no 0/O, 1/I/L). */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function randomCode(prefix: string, length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return prefix + Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

/**
 * A code input (discount or gift card code) with a Generate button that fills in a random,
 * easy-to-read code. The merchant can still type their own.
 */
export function CodeField({
  name,
  label,
  hint,
  placeholder,
  prefix = '',
  length = 8,
  required,
  maxLength,
}: {
  name: string;
  label: string;
  hint?: string;
  placeholder?: string;
  /** Put in front of generated codes, e.g. "SALE-". */
  prefix?: string;
  length?: number;
  required?: boolean;
  maxLength?: number;
}) {
  const { id, error, value } = useField(name);
  const input = useRef<HTMLInputElement>(null);
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <div className="flex gap-2">
        <input
          ref={input}
          id={id}
          name={name}
          defaultValue={value}
          required={required}
          maxLength={maxLength}
          placeholder={placeholder}
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`${inputClass} w-full py-2 uppercase aria-[invalid=true]:border-red-500`}
        />
        <button
          type="button"
          className={buttonClass('secondary', 'sm')}
          onClick={() => {
            if (!input.current) return;
            input.current.value = randomCode(prefix, length);
            input.current.focus();
          }}
        >
          Generate
        </button>
      </div>
    </FieldShell>
  );
}
