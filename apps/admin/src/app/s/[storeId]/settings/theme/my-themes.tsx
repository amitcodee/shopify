'use client';

import type { ReactNode } from 'react';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/icons';
import { buttonClass } from '@/components/ui';
import {
  createThemeAction,
  deleteThemeAction,
  duplicateThemeAction,
  editThemeAction,
  type LibraryResult,
  publishThemeAction,
  renameThemeAction,
} from './library-actions';

export interface LibraryTheme {
  id: string;
  name: string;
  updatedAt: string;
  live: boolean;
  editing: boolean;
}

export interface TemplateOption {
  id: string;
  name: string;
  industryLabel: string;
}

const field =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs ' +
  'focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15';

/** The theme library: the merchant's own themes, built from blocks in the editor (Pro). */
export function MyThemes({
  storeId,
  allowed,
  canEdit,
  themes,
  previews,
  templates,
}: {
  storeId: string;
  allowed: boolean;
  canEdit: boolean;
  themes: LibraryTheme[];
  previews: Record<string, ReactNode>;
  templates: TemplateOption[];
}) {
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (action: () => Promise<LibraryResult>) =>
    start(async () => {
      setError(null);
      const result = await action();
      if (!result.ok) setError(result.error);
    });

  if (!allowed) {
    return (
      <div className="rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-6">
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-semibold text-white">
          <Icon name="sparkles" className="h-3.5 w-3.5" />
          Pro
        </span>
        <h3 className="mt-3 text-lg font-semibold text-slate-900">Design your own themes</h3>
        <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">
          Build a theme from scratch with blocks (headings, banners, images, FAQs, videos and more),
          save as many designs as you like, and switch your store between them in one click.
          Included in the Pro plan, along with every premium template.
        </p>
        {themes.length > 0 ? (
          <p className="mt-2 text-sm text-slate-600">
            Your saved themes are kept. Upgrade again to edit or publish them.
          </p>
        ) : null}
        <Link
          href={`/s/${storeId}/settings/billing`}
          className={`${buttonClass('primary', 'sm')} mt-4`}
        >
          Upgrade to Pro
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {creating ? (
        <CreateTheme
          templates={templates}
          pending={pending}
          onCancel={() => setCreating(false)}
          onCreate={(input) => run(() => createThemeAction(storeId, input))}
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {canEdit && !creating ? (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex min-h-56 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-white text-slate-600 transition hover:border-indigo-400 hover:text-indigo-700"
          >
            <span className="grid size-11 place-items-center rounded-full bg-indigo-50 text-indigo-600">
              <Icon name="plus" className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold">Create a theme</span>
            <span className="px-6 text-center text-xs text-slate-500">
              Start blank, from your live design, or from any template
            </span>
          </button>
        ) : null}
        {themes.map((theme) => (
          <ThemeCard
            key={theme.id}
            theme={theme}
            preview={previews[theme.id]}
            canEdit={canEdit}
            pending={pending}
            onEdit={() => run(() => editThemeAction(storeId, theme.id))}
            onPublish={() => run(() => publishThemeAction(storeId, theme.id))}
            onRename={(name) => run(() => renameThemeAction(storeId, theme.id, name))}
            onDuplicate={() => run(() => duplicateThemeAction(storeId, theme.id))}
            onDelete={() => run(() => deleteThemeAction(storeId, theme.id))}
          />
        ))}
      </div>
      {themes.length === 0 && !canEdit ? (
        <p className="text-sm text-slate-500">No saved themes yet.</p>
      ) : null}
    </div>
  );
}

function ThemeCard({
  theme,
  preview,
  canEdit,
  pending,
  onEdit,
  onPublish,
  onRename,
  onDuplicate,
  onDelete,
}: {
  theme: LibraryTheme;
  preview: ReactNode;
  canEdit: boolean;
  pending: boolean;
  onEdit: () => void;
  onPublish: () => void;
  onRename: (name: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(theme.name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const updated = new Date(theme.updatedAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
      <div className="border-b border-slate-100 bg-slate-50 p-3">{preview}</div>
      <div className="flex flex-1 flex-col p-4">
        {renaming ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) onRename(name.trim());
              setRenaming(false);
            }}
            className="flex gap-2"
          >
            <label htmlFor={`name-${theme.id}`} className="sr-only">
              Theme name
            </label>
            <input
              id={`name-${theme.id}`}
              autoFocus
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              className={field}
            />
            <button type="submit" className={buttonClass('primary', 'sm')}>
              Save
            </button>
          </form>
        ) : (
          <div className="flex items-start gap-2">
            <h3 className="min-w-0 flex-1 truncate font-semibold text-slate-900">{theme.name}</h3>
            {theme.live ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            ) : null}
            {theme.editing ? (
              <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                In editor
              </span>
            ) : null}
          </div>
        )}
        <p className="mt-0.5 text-xs text-slate-500">Saved {updated}</p>

        {canEdit ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={onEdit}
              className={buttonClass('primary', 'sm')}
            >
              <Icon name="palette" className="-ml-0.5 h-4 w-4" />
              Customize
            </button>
            {theme.live ? null : (
              <button
                type="button"
                disabled={pending}
                onClick={onPublish}
                className={buttonClass('secondary', 'sm')}
              >
                Publish
              </button>
            )}
            <span className="ml-auto flex">
              <SmallButton label="Rename" icon="pencil" onClick={() => setRenaming(true)} />
              <SmallButton label="Duplicate" icon="layers" onClick={onDuplicate} />
              <SmallButton label="Delete" icon="trash" onClick={() => setConfirmDelete(true)} />
            </span>
          </div>
        ) : null}
        {confirmDelete ? (
          <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
            Delete “{theme.name}”? {theme.live ? 'Your store keeps its current look. ' : ''}This
            cannot be undone.
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setConfirmDelete(false);
                  onDelete();
                }}
                className="rounded-md bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
              >
                Delete theme
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-md px-3 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}

function SmallButton({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: 'pencil' | 'layers' | 'trash';
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      onClick={onClick}
      className={`rounded-md p-1.5 text-slate-500 hover:bg-slate-100 ${
        icon === 'trash' ? 'hover:text-red-600' : 'hover:text-slate-800'
      }`}
    >
      <Icon name={icon} className="h-4 w-4" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

function CreateTheme({
  templates,
  pending,
  onCancel,
  onCreate,
}: {
  templates: TemplateOption[];
  pending: boolean;
  onCancel: () => void;
  onCreate: (input: {
    name: string;
    source: 'blank' | 'live' | 'template';
    templateId?: string;
  }) => void;
}) {
  const [name, setName] = useState('');
  const [source, setSource] = useState<'blank' | 'live' | 'template'>('blank');
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '');
  const industries = [...new Set(templates.map((t) => t.industryLabel))];
  const sources = [
    {
      id: 'blank',
      title: 'Blank page',
      text: 'Just your header, hero and two blocks. Build the rest.',
    },
    { id: 'live', title: 'My live design', text: 'A copy of what your store shows now.' },
    { id: 'template', title: 'A template', text: 'Any design from the template store.' },
  ] as const;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onCreate({
          name: name.trim(),
          source,
          templateId: source === 'template' ? templateId : undefined,
        });
      }}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"
    >
      <h3 className="font-semibold text-slate-900">Create a theme</h3>
      <div className="mt-4 max-w-sm">
        <label htmlFor="theme-name" className="mb-1.5 block text-sm font-medium text-slate-700">
          Theme name
        </label>
        <input
          id="theme-name"
          required
          autoFocus
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Diwali sale"
          className={field}
        />
      </div>
      <fieldset className="mt-4">
        <legend className="mb-1.5 text-sm font-medium text-slate-700">Start from</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {sources.map((s) => (
            <label
              key={s.id}
              className={`cursor-pointer rounded-lg border p-3 transition ${
                source === s.id
                  ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <input
                type="radio"
                name="source"
                value={s.id}
                checked={source === s.id}
                onChange={() => setSource(s.id)}
                className="sr-only"
              />
              <span className="block text-sm font-semibold text-slate-900">{s.title}</span>
              <span className="mt-0.5 block text-xs text-slate-500">{s.text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {source === 'template' ? (
        <div className="mt-4 max-w-sm">
          <label
            htmlFor="theme-template"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Template
          </label>
          <select
            id="theme-template"
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            className={field}
          >
            {industries.map((industry) => (
              <optgroup key={industry} label={industry}>
                {templates
                  .filter((t) => t.industryLabel === industry)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
      ) : null}
      <div className="mt-5 flex gap-2">
        <button
          type="submit"
          disabled={pending || !name.trim()}
          className={buttonClass('primary', 'sm')}
        >
          {pending ? 'Creating…' : 'Create and open editor'}
        </button>
        <button type="button" onClick={onCancel} className={buttonClass('secondary', 'sm')}>
          Cancel
        </button>
      </div>
    </form>
  );
}
