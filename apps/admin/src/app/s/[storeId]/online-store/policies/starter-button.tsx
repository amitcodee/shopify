'use client';

import { buttonClass } from '@/components/ui';

/** Fills the policy box in the same form with a starter outline, when the box is empty. */
export function StarterButton({ text }: { text: string }) {
  return (
    <button
      type="button"
      className={buttonClass('ghost', 'sm')}
      onClick={(event) => {
        const field = event.currentTarget.form?.elements.namedItem('body');
        if (!(field instanceof HTMLTextAreaElement)) return;
        if (field.value.trim() !== '') {
          field.focus();
          return;
        }
        field.value = text;
        field.focus();
        field.setSelectionRange(0, 0);
        field.scrollTop = 0;
      }}
    >
      Fill in a starter
    </button>
  );
}
