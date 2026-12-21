'use client';

import type { MarketingAudience, MarketingContent, MarketingOverview } from '@repo/contracts';
import { useState } from 'react';
import { ActionForm, CheckboxField, Field, SubmitButton, TextAreaField } from '@/components/form';
import { AUDIENCES } from './audiences';
import { saveReminderAction, sendCampaignAction } from './actions';

function ContentFields({ content }: { content: MarketingContent }) {
  return (
    <>
      <Field
        name="subject"
        label="Subject"
        required
        maxLength={150}
        defaultValue={content.subject}
      />
      <Field
        name="heading"
        label="Heading"
        required
        maxLength={150}
        defaultValue={content.heading}
      />
      <TextAreaField
        name="body"
        label="Message"
        required
        rows={9}
        maxLength={5000}
        defaultValue={content.body}
        hint="Leave a blank line between paragraphs. {{name}} becomes the person's first name."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="buttonLabel"
          label="Button text"
          required
          maxLength={40}
          defaultValue={content.buttonLabel}
        />
        <Field
          name="buttonUrl"
          label="Button link"
          type="url"
          required
          maxLength={500}
          defaultValue={content.buttonUrl}
        />
      </div>
    </>
  );
}

const people = (n: number) => `${n.toLocaleString('en-IN')} ${n === 1 ? 'person' : 'people'}`;

/** Pick a group, edit its ready-made email, test it, send it. */
export function CampaignForm({ audiences }: { audiences: MarketingOverview['audiences'] }) {
  const [selected, setSelected] = useState<MarketingAudience>('checkout_abandoned');
  const audience = audiences.find((a) => a.id === selected) ?? audiences[0]!;
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-800">Who gets it</legend>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {audiences.map((a) => (
            <label
              key={a.id}
              className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-slate-900 ${
                a.id === selected
                  ? 'border-emerald-600 bg-emerald-50/50'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <input
                type="radio"
                name="audience-choice"
                checked={a.id === selected}
                onChange={() => setSelected(a.id)}
                className="mt-0.5 h-4 w-4 shrink-0"
              />
              <span className="min-w-0 text-sm">
                <span className="font-medium text-slate-900">{AUDIENCES[a.id].label}</span>{' '}
                <span className="text-slate-500 tabular-nums">
                  ({a.count.toLocaleString('en-IN')})
                </span>
                <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                  {AUDIENCES[a.id].description}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {/* Remounted per group, so each one starts from its own text. */}
      <ActionForm key={audience.id} action={sendCampaignAction}>
        <input type="hidden" name="audience" value={audience.id} />
        <ContentFields content={audience.draft} />
        <CheckboxField
          name="confirm"
          label={`Yes, send this to ${people(audience.count)}`}
          hint="Needed only for the real send. A test goes to your own email."
        />
        <div className="flex flex-wrap gap-2">
          <SubmitButton name="intent" value="send" disabled={audience.count === 0}>
            Send to {people(audience.count)}
          </SubmitButton>
          <SubmitButton name="intent" value="test" variant="secondary">
            Send me a test
          </SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}

export function ReminderForm({ reminder }: { reminder: MarketingOverview['reminder'] }) {
  return (
    <ActionForm action={saveReminderAction}>
      <CheckboxField
        name="enabled"
        label="Send this automatically"
        defaultChecked={reminder.enabled}
        hint="Goes out about 3 hours after someone leaves a plan checkout without paying, once per person. Checkouts left before you switch it on are not emailed."
      />
      <details className="rounded-lg border border-slate-200 p-4">
        <summary className="cursor-pointer text-sm font-medium text-slate-800">
          Edit the email
        </summary>
        <div className="mt-4 space-y-4">
          <ContentFields content={reminder} />
        </div>
      </details>
      <SubmitButton>Save reminder</SubmitButton>
    </ActionForm>
  );
}
