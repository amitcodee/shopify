'use client';

import {
  BLOCK_TYPES,
  type BlockId,
  type BlockType,
  findThemeTemplate,
  STYLED_SECTIONS,
  type SectionDesign,
  type StyledSection,
  type HomeSlot,
  isBlockId,
  MAX_BLOCKS,
  newBlock,
  type ThemeBlock,
  type PreviewMessage,
  STORE_APP_CATALOG,
  type StoreAppId,
  type StoreApps,
  type Theme,
  THEME_DRAFT_PARAM,
} from '@repo/contracts';
import Link from 'next/link';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/icons';
import {
  askAiAction,
  discardDraftAction,
  previewTokenAction,
  publishDraftAction,
  saveAppsAction,
  saveDraftAction,
} from './actions';
import { BlockSettings, DesignSettings } from './block-settings';
import { FieldControl, OwnedStylesContext } from './editor-fields';
import {
  AI_IDEAS,
  BLOCK_CATEGORIES,
  BLOCK_DEFS,
  blockSummary,
  PREVIEW_PAGES,
  SECTION_NOTES,
  SECTIONS,
  type SectionId,
  THEME_GROUPS,
} from './editor-schema';

type Panel = 'sections' | 'theme' | 'apps';
type Device = 'desktop' | 'mobile';
type Status =
  { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved' } | { kind: 'error'; message: string };

const same = (a: Theme, b: Theme) => JSON.stringify(a) === JSON.stringify(b);

/**
 * The theme editor: a live preview of the storefront with the store's unpublished draft,
 * section and theme settings, apps, and an AI assistant. Every change is saved to the draft
 * (never to the live store) until the merchant publishes.
 */
export function ThemeEditor({
  storeId,
  storeName,
  storefrontUrl,
  live,
  draft,
  editing: initialEditing,
  previewToken,
  apps: initialApps,
  aiEnabled,
  aiOwnModel = false,
  canEdit,
  exitHref,
  ownedStyles = [],
}: {
  storeId: string;
  storeName: string;
  storefrontUrl: string;
  live: Theme;
  draft: Theme | null;
  /** The saved theme (My themes) open in the editor; null when editing the live design. */
  editing: { id: string; name: string } | null;
  previewToken: string;
  apps: StoreApps;
  aiEnabled: boolean;
  /** Runs on the store's own model (AI design app): reference images and links allowed. */
  aiOwnModel?: boolean;
  canEdit: boolean;
  exitHref: string;
  /** Paid design styles this store may use, for the hero layout list. */
  ownedStyles?: string[];
}) {
  const owned = useMemo(() => new Set(ownedStyles), [ownedStyles]);
  const [theme, setTheme] = useState<Theme>(draft ?? live);
  const [published, setPublished] = useState<Theme>(live);
  const [hasDraft, setHasDraft] = useState(draft !== null);
  const [editing, setEditing] = useState(initialEditing);
  const [past, setPast] = useState<Theme[]>([]);
  const [future, setFuture] = useState<Theme[]>([]);
  const [panel, setPanel] = useState<Panel>('sections');
  const [selected, setSelected] = useState<SectionId | BlockId | null>(null);
  const [device, setDevice] = useState<Device>('desktop');
  const [page, setPage] = useState<string>('/');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [token, setToken] = useState(previewToken);
  const [apps, setApps] = useState(initialApps);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [notice, setNotice] = useState<{ text: string; undo?: Theme } | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const saved = useRef<Theme>(draft ?? live);

  const storefrontOrigin = useMemo(() => new URL(storefrontUrl).origin, [storefrontUrl]);
  const src = useMemo(() => {
    const url = new URL(page, storefrontUrl);
    url.searchParams.set(THEME_DRAFT_PARAM, token);
    return url.toString();
  }, [page, storefrontUrl, token]);

  const post = useCallback(
    (message: PreviewMessage) =>
      frame.current?.contentWindow?.postMessage(message, storefrontOrigin),
    [storefrontOrigin],
  );

  /** Records an edit (undoable). */
  const change = useCallback(
    (next: Theme) => {
      setTheme((current) => {
        if (same(current, next)) return current;
        setPast((p) => [...p.slice(-49), current]);
        setFuture([]);
        return next;
      });
    },
    [setTheme],
  );

  const undo = useCallback(() => {
    setPast((p) => {
      const previous = p.at(-1);
      if (!previous) return p;
      setTheme((current) => {
        setFuture((f) => [current, ...f]);
        return previous;
      });
      return p.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((f) => {
      const next = f[0];
      if (!next) return f;
      setTheme((current) => {
        setPast((p) => [...p, current]);
        return next;
      });
      return f.slice(1);
    });
  }, []);

  // Content blocks: inserted, copied, removed and edited like sections, but any number of them.
  const blocks = theme.settings.blocks;
  const order = theme.settings.sectionOrder;
  const selectedBlock =
    selected && isBlockId(selected) ? (blocks.find((b) => b.id === selected) ?? null) : null;
  const selectedSection = selected && !isBlockId(selected) ? selected : null;
  const saveBlocks = (nextBlocks: ThemeBlock[], nextOrder: HomeSlot[]) =>
    change({
      ...theme,
      settings: { ...theme.settings, blocks: nextBlocks, sectionOrder: nextOrder },
    });
  /** Puts a block right after the selected one (or section), else at the end. */
  const placeAfterSelection = (blockId: BlockId) => {
    // Above the slots (announcement, header, hero): first; footer or nothing selected: last.
    const top = selected === 'announcement' || selected === 'header' || selected === 'hero';
    const at = selected ? order.indexOf(selected as HomeSlot) : -1;
    const next = [...order];
    next.splice(top ? 0 : at >= 0 ? at + 1 : next.length, 0, blockId);
    return next;
  };
  const insertBlock = (type: BlockType) => {
    if (blocks.length >= MAX_BLOCKS) return;
    const block = newBlock(type, newBlockId());
    saveBlocks([...blocks, block], placeAfterSelection(block.id as BlockId));
    setSelected(block.id as BlockId);
    setPanel('sections');
  };
  const duplicateBlock = (block: ThemeBlock) => {
    if (blocks.length >= MAX_BLOCKS) return;
    const copy = { ...structuredClone(block), id: newBlockId() } as ThemeBlock;
    saveBlocks([...blocks, copy], placeAfterSelection(copy.id as BlockId));
    setSelected(copy.id as BlockId);
  };
  const removeBlock = (block: ThemeBlock) => {
    saveBlocks(
      blocks.filter((b) => b.id !== block.id),
      order.filter((id) => id !== block.id),
    );
    setSelected(null);
    setNotice({ text: `${BLOCK_DEFS[block.type].label} block removed.`, undo: theme });
  };
  const updateBlock = (next: ThemeBlock) =>
    saveBlocks(
      blocks.map((b) => (b.id === next.id ? next : b)),
      order,
    );
  const moveSlot = (id: HomeSlot, by: -1 | 1) => {
    const from = order.indexOf(id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= order.length) return;
    const next = [...order];
    next.splice(to, 0, ...next.splice(from, 1));
    change({ ...theme, settings: { ...theme.settings, sectionOrder: next } });
  };

  // Autosave the draft shortly after each change, then refresh the preview.
  useEffect(() => {
    if (!canEdit || same(theme, saved.current)) return;
    const timer = setTimeout(async () => {
      setStatus({ kind: 'saving' });
      const result = await saveDraftAction(storeId, theme);
      if (!result.ok) {
        setStatus({ kind: 'error', message: result.error });
        return;
      }
      saved.current = theme;
      setHasDraft(true);
      setStatus({ kind: 'saved' });
      post({ source: 'cp-editor', type: 'refresh' });
    }, 500);
    return () => clearTimeout(timer);
  }, [theme, canEdit, storeId, post]);

  // Preview tokens last two hours; renew well before that during a long session.
  useEffect(() => {
    const timer = setInterval(
      async () => {
        const result = await previewTokenAction(storeId);
        if (result.ok) setToken(result.data.token);
      },
      90 * 60 * 1000,
    );
    return () => clearInterval(timer);
  }, [storeId]);

  // Messages from the preview frame: clicking a section selects it here.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== storefrontOrigin) return;
      const data = event.data as PreviewMessage | null;
      if (!data || data.source !== 'cp-preview') return;
      if (data.type === 'section' && (data.section in SECTIONS || isBlockId(data.section))) {
        setSelected(data.section as SectionId | BlockId);
        setPanel('sections');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [storefrontOrigin]);

  useEffect(() => {
    if (selected) post({ source: 'cp-editor', type: 'select', section: selected });
  }, [selected, post]);

  // Keyboard: undo / redo.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select')) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const publish = async () => {
    setPublishing(true);
    const result = await publishDraftAction(storeId, theme);
    setPublishing(false);
    if (!result.ok) {
      setStatus({ kind: 'error', message: result.error });
      return;
    }
    saved.current = result.data;
    setPublished(result.data);
    setHasDraft(false);
    setEditing(null);
    setStatus({ kind: 'idle' });
    setNotice({
      text: editing
        ? `“${editing.name}” is live. Your storefront updates within 30 seconds.`
        : 'Published. Your storefront updates within 30 seconds.',
    });
  };

  const discard = async () => {
    setConfirmDiscard(false);
    const result = await discardDraftAction(storeId);
    if (!result.ok) {
      setStatus({ kind: 'error', message: result.error });
      return;
    }
    saved.current = result.data;
    setTheme(result.data);
    setPublished(result.data);
    setPast([]);
    setFuture([]);
    setHasDraft(false);
    if (editing)
      setNotice({ text: `Closed “${editing.name}”. Its changes are saved in My themes.` });
    setEditing(null);
    setStatus({ kind: 'idle' });
    post({ source: 'cp-editor', type: 'refresh' });
  };

  const toggleApp = async (id: StoreAppId) => {
    const next = { ...apps, [id]: { ...apps[id], enabled: !apps[id].enabled } } as StoreApps;
    setApps(next);
    const result = await saveAppsAction(storeId, next);
    if (!result.ok) {
      setApps(apps);
      setStatus({ kind: 'error', message: result.error });
      return;
    }
    // Apps apply to the live store at once; the preview picks them up after the shop cache.
    setNotice({
      text: `${STORE_APP_CATALOG.find((a) => a.id === id)?.name} ${next[id].enabled ? 'turned on' : 'turned off'}.`,
    });
    setTimeout(() => post({ source: 'cp-editor', type: 'refresh' }), 300);
  };

  const template = findThemeTemplate(theme.settings.template);
  const dirty = hasDraft && !same(theme, published);

  return (
    <OwnedStylesContext.Provider value={owned}>
      <div className="fixed inset-0 z-[70] flex flex-col bg-slate-100 text-slate-900">
        {/* Top bar */}
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-2 sm:gap-3 sm:px-3">
          <Link
            href={exitHref}
            className="flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Exit the theme editor"
          >
            <Icon name="chevronLeft" className="h-5 w-5" />
          </Link>
          <span className="h-6 w-px bg-slate-200" aria-hidden />
          <nav aria-label="Editor panels" className="flex items-center gap-1">
            {(
              [
                ['sections', 'layers', 'Sections'],
                ['theme', 'palette', 'Theme settings'],
                ['apps', 'apps', 'Apps'],
              ] as [Panel, IconName, string][]
            ).map(([id, icon, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={panel === id}
                title={label}
                onClick={() => setPanel(id)}
                className={`flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition ${
                  panel === id
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon name={icon} className="h-[18px] w-[18px]" />
                <span className="hidden xl:inline">{label}</span>
              </button>
            ))}
          </nav>

          <div className="mx-auto flex min-w-0 items-center gap-2 text-sm">
            <span className="hidden truncate font-semibold md:inline">
              {editing ? editing.name : template ? template.name : 'Custom theme'}
            </span>
            {editing ? (
              <span
                title="Every change is saved into this theme. Publish to put it on your store."
                className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-800"
              >
                My theme
              </span>
            ) : dirty ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                Unpublished changes
              </span>
            ) : (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                Live
              </span>
            )}
            <label className="sr-only" htmlFor="preview-page">
              Preview page
            </label>
            <select
              id="preview-page"
              value={page}
              onChange={(e) => setPage(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white py-1.5 pr-8 pl-2.5 text-sm"
            >
              {PREVIEW_PAGES.map((p) => (
                <option key={p.path} value={p.path}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1">
            <SaveStatus status={status} />
            <div
              className="hidden items-center rounded-lg bg-slate-100 p-0.5 md:flex"
              role="group"
              aria-label="Preview size"
            >
              {(
                [
                  ['desktop', 'desktop', 'Desktop'],
                  ['mobile', 'mobile', 'Mobile'],
                ] as [Device, IconName, string][]
              ).map(([id, icon, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={device === id}
                  title={label}
                  onClick={() => setDevice(id)}
                  className={`flex size-8 items-center justify-center rounded-md ${
                    device === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  <Icon name={icon} />
                  <span className="sr-only">{label}</span>
                </button>
              ))}
            </div>
            <IconButton label="Undo" icon="undo" disabled={past.length === 0} onClick={undo} />
            <IconButton label="Redo" icon="redo" disabled={future.length === 0} onClick={redo} />
            {canEdit && hasDraft ? (
              confirmDiscard ? (
                <span className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={discard}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500"
                  >
                    {editing ? 'Close theme' : 'Discard changes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                    className="rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
                  >
                    Keep
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(true)}
                  title={editing ? 'Stop editing; your changes stay saved in My themes' : undefined}
                  className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 lg:block"
                >
                  {editing ? 'Close' : 'Discard'}
                </button>
              )
            ) : null}
            {canEdit ? (
              <button
                type="button"
                onClick={publish}
                disabled={!hasDraft || publishing || status.kind === 'saving'}
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-40"
              >
                {publishing ? 'Publishing…' : editing ? 'Publish theme' : 'Publish'}
              </button>
            ) : null}
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          {/* Left panel */}
          <aside className="w-72 shrink-0 overflow-y-auto border-r border-slate-200 bg-white">
            {panel === 'sections' ? (
              <SectionsPanel
                theme={theme}
                selected={selected}
                onSelect={setSelected}
                onChange={change}
                onInsert={insertBlock}
                canEdit={canEdit}
              />
            ) : null}
            {panel === 'theme' ? (
              <div className="p-4">
                <h2 className="text-sm font-semibold">Theme settings</h2>
                <div className="mt-3 divide-y divide-slate-100">
                  {THEME_GROUPS.map((group, i) => (
                    <details key={group.title} open={i === 0} className="group py-3">
                      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
                        {group.title}
                        <Icon
                          name="chevronDown"
                          className="h-4 w-4 text-slate-400 transition group-open:rotate-180"
                        />
                      </summary>
                      <div className="mt-3 space-y-3">
                        {group.fields.map((field, j) => (
                          <FieldControl
                            key={`${group.title}-${j}`}
                            field={field}
                            theme={theme}
                            onChange={change}
                            disabled={!canEdit}
                          />
                        ))}
                      </div>
                    </details>
                  ))}
                </div>
                <Link
                  href={`${exitHref}?tab=templates`}
                  className="mt-4 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                >
                  Start from another template
                  <Icon name="arrowRight" />
                </Link>
              </div>
            ) : null}
            {panel === 'apps' ? (
              <div className="p-4">
                <h2 className="text-sm font-semibold">Apps</h2>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Turning an app on or off applies to your live store right away.
                </p>
                <ul className="mt-4 space-y-2">
                  {STORE_APP_CATALOG.map((app) => (
                    <li key={app.id} className="rounded-lg border border-slate-200 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{app.name}</p>
                          <p className="mt-0.5 text-xs leading-5 text-slate-500">{app.tagline}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={apps[app.id].enabled}
                          aria-label={`${app.name}: ${apps[app.id].enabled ? 'on' : 'off'}`}
                          disabled={!canEdit}
                          onClick={() => toggleApp(app.id)}
                          className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
                            apps[app.id].enabled ? 'bg-indigo-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                              apps[app.id].enabled ? 'translate-x-4' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/s/${storeId}/apps`}
                  className="mt-4 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                >
                  Configure apps
                  <Icon name="arrowRight" />
                </Link>
              </div>
            ) : null}
          </aside>

          {/* Preview */}
          <main className="relative flex min-w-0 flex-1 flex-col items-center overflow-hidden p-3">
            <div
              className={`relative h-full overflow-hidden rounded-xl bg-white shadow-[0_10px_40px_-15px_rgb(15_23_42/0.35)] ring-1 ring-slate-900/10 transition-[width] duration-300 ${
                device === 'mobile' ? 'w-[390px]' : 'w-full'
              }`}
            >
              <iframe
                ref={frame}
                key={token}
                src={src}
                title={`Preview of ${storeName}`}
                className="h-full w-full"
                onLoad={() => {
                  if (selected) post({ source: 'cp-editor', type: 'select', section: selected });
                }}
              />
            </div>
            {canEdit && aiEnabled ? (
              <AiBar
                rich={aiOwnModel}
                onAsk={async (prompt, images, url) => {
                  const form = new FormData();
                  form.set('payload', JSON.stringify({ prompt, theme, url }));
                  for (const image of images) form.append('images', image);
                  const result = await askAiAction(storeId, form);
                  if (!result.ok) return result.error;
                  if (result.data.changed.length === 0) {
                    setNotice({ text: result.data.summary || 'Nothing needed changing.' });
                    return null;
                  }
                  const before = theme;
                  change(result.data.theme);
                  setNotice({ text: result.data.summary, undo: before });
                  return null;
                }}
              />
            ) : canEdit ? (
              <a
                href={`/s/${storeId}/apps#aiDesign`}
                className="absolute bottom-6 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-slate-700 shadow-[0_12px_40px_-12px_rgb(15_23_42/0.45)] ring-1 ring-slate-900/10 backdrop-blur hover:text-indigo-700"
              >
                <Icon name="sparkles" className="h-4 w-4 text-indigo-600" />
                Design with AI: turn on AI design in Apps
              </a>
            ) : null}
            {notice ? (
              <div
                role="status"
                className="absolute top-6 left-1/2 z-10 flex max-w-lg -translate-x-1/2 items-start gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl"
              >
                <Icon name="sparkles" className="mt-0.5 h-4 w-4 text-indigo-300" />
                <p className="flex-1 leading-6">{notice.text}</p>
                {notice.undo ? (
                  <button
                    type="button"
                    onClick={() => {
                      change(notice.undo as Theme);
                      setNotice(null);
                    }}
                    className="font-semibold text-indigo-300 hover:text-white"
                  >
                    Undo
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="Dismiss"
                  className="text-slate-400 hover:text-white"
                >
                  <Icon name="close" />
                </button>
              </div>
            ) : null}
          </main>

          {/* Section settings */}
          {selectedBlock ? (
            <aside
              aria-label={`${BLOCK_DEFS[selectedBlock.type].label} block settings`}
              className="w-80 shrink-0 overflow-y-auto border-l border-slate-200 bg-white"
            >
              <div className="flex items-center gap-1 border-b border-slate-100 px-3 py-2.5">
                <Icon
                  name={BLOCK_DEFS[selectedBlock.type].icon}
                  className="ml-1 h-4 w-4 text-slate-500"
                />
                <h2 className="ml-1 flex-1 text-sm font-semibold">
                  {BLOCK_DEFS[selectedBlock.type].label}
                </h2>
                {canEdit ? (
                  <>
                    <ToolButton
                      label="Move up"
                      icon="arrowUp"
                      onClick={() => moveSlot(selectedBlock.id as BlockId, -1)}
                    />
                    <ToolButton
                      label="Move down"
                      icon="arrowDown"
                      onClick={() => moveSlot(selectedBlock.id as BlockId, 1)}
                    />
                    <ToolButton
                      label="Duplicate"
                      icon="layers"
                      onClick={() => duplicateBlock(selectedBlock)}
                    />
                    <ToolButton
                      label="Delete block"
                      icon="trash"
                      danger
                      onClick={() => removeBlock(selectedBlock)}
                    />
                  </>
                ) : null}
                <ToolButton
                  label="Close block settings"
                  icon="close"
                  onClick={() => setSelected(null)}
                />
              </div>
              <BlockSettings
                key={selectedBlock.id}
                block={selectedBlock}
                onChange={updateBlock}
                onApplyAll={(design) => change(styleEverywhere(theme, design))}
                disabled={!canEdit}
                colors={{
                  brand: theme.settings.brandColor,
                  accent: theme.settings.accentColor,
                  surface: theme.settings.surfaceColor,
                }}
              />
            </aside>
          ) : selectedSection ? (
            <aside
              aria-label={`${SECTIONS[selectedSection].label} settings`}
              className="w-80 shrink-0 overflow-y-auto border-l border-slate-200 bg-white"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
                <Icon name={SECTIONS[selectedSection].icon} className="h-4 w-4 text-slate-500" />
                <h2 className="flex-1 text-sm font-semibold">{SECTIONS[selectedSection].label}</h2>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close section settings"
                  className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                >
                  <Icon name="close" />
                </button>
              </div>
              <SectionSettings
                key={selectedSection}
                id={selectedSection}
                storeId={storeId}
                theme={theme}
                onChange={change}
                canEdit={canEdit}
              />
            </aside>
          ) : null}
        </div>
      </div>
    </OwnedStylesContext.Provider>
  );
}

/** A fresh block id, e.g. `b-3f9a0c1d`. */
function newBlockId(): BlockId {
  return `b-${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`;
}

function ToolButton({
  label,
  icon,
  danger,
  onClick,
}: {
  label: string;
  icon: IconName;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      onClick={onClick}
      className={`rounded-md p-1.5 text-slate-500 hover:bg-slate-100 ${
        danger ? 'hover:text-red-600' : 'hover:text-slate-800'
      }`}
    >
      <Icon name={icon} className="h-4 w-4" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

function IconButton({
  label,
  icon,
  disabled,
  onClick,
}: {
  label: string;
  icon: IconName;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35"
    >
      <Icon name={icon} />
      <span className="sr-only">{label}</span>
    </button>
  );
}

function SaveStatus({ status }: { status: Status }) {
  if (status.kind === 'idle') return null;
  if (status.kind === 'error') {
    return (
      <span
        role="alert"
        className="mr-1 hidden max-w-56 truncate text-xs text-red-600 lg:inline"
        title={status.message}
      >
        Not saved: {status.message}
      </span>
    );
  }
  return (
    <span className="mr-1 hidden text-xs text-slate-500 lg:inline" aria-live="polite">
      {status.kind === 'saving' ? 'Saving draft…' : 'Draft saved'}
    </span>
  );
}

function SectionRow({
  id,
  theme,
  selected,
  onSelect,
  onChange,
  canEdit,
  handle,
}: {
  id: SectionId;
  theme: Theme;
  selected: boolean;
  onSelect: () => void;
  onChange: (next: Theme) => void;
  canEdit: boolean;
  handle?: ReactNode;
}) {
  const section = SECTIONS[id];
  const visible = section.visibility ? theme.settings[section.visibility] : true;
  return (
    <div
      className={`group flex items-center gap-1 rounded-lg pr-1 ${
        selected ? 'bg-indigo-50 text-indigo-800' : 'hover:bg-slate-50'
      }`}
    >
      {handle}
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected ? 'true' : undefined}
        className={`flex min-w-0 flex-1 items-center gap-2 py-2 text-left text-sm ${handle ? '' : 'pl-2'} ${
          visible ? '' : 'text-slate-400'
        }`}
      >
        <Icon name={section.icon} className="h-4 w-4 shrink-0 text-slate-400" />
        <span className="truncate">{section.label}</span>
      </button>
      {section.visibility && canEdit ? (
        <button
          type="button"
          title={visible ? `Hide ${section.label}` : `Show ${section.label}`}
          aria-pressed={!visible}
          onClick={() =>
            onChange({
              ...theme,
              settings: { ...theme.settings, [section.visibility as string]: !visible },
            })
          }
          className={`rounded-md p-1 text-slate-400 hover:bg-white hover:text-slate-700 ${
            visible ? 'opacity-0 group-hover:opacity-100 focus:opacity-100' : ''
          }`}
        >
          <Icon name={visible ? 'eye' : 'eyeOff'} />
          <span className="sr-only">
            {visible ? `Hide ${section.label}` : `Show ${section.label}`}
          </span>
        </button>
      ) : null}
    </div>
  );
}

function SectionsPanel({
  theme,
  selected,
  onSelect,
  onChange,
  onInsert,
  canEdit,
}: {
  theme: Theme;
  selected: SectionId | BlockId | null;
  onSelect: (id: SectionId | BlockId) => void;
  onChange: (next: Theme) => void;
  onInsert: (type: BlockType) => void;
  canEdit: boolean;
}) {
  const [dragging, setDragging] = useState<number | null>(null);
  const blocks = theme.settings.blocks;
  // Order entries without a block are skipped; blocks missing from the order are shown last.
  const order: HomeSlot[] = [
    ...theme.settings.sectionOrder.filter(
      (id) => !isBlockId(id) || blocks.some((b) => b.id === id),
    ),
    ...blocks
      .filter((b) => !theme.settings.sectionOrder.includes(b.id as BlockId))
      .map((b) => b.id as BlockId),
  ];
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [item] = next.splice(from, 1) as [HomeSlot];
    next.splice(to, 0, item);
    onChange({ ...theme, settings: { ...theme.settings, sectionOrder: next } });
  };
  const slotRow = (id: HomeSlot, handle?: ReactNode) => {
    if (!isBlockId(id)) return row(id, handle);
    const block = blocks.find((b) => b.id === id);
    return block ? (
      <BlockRow
        block={block}
        selected={selected === id}
        onSelect={() => onSelect(id)}
        handle={handle}
      />
    ) : null;
  };
  const label = (id: HomeSlot) => {
    if (!isBlockId(id)) return SECTIONS[id].label;
    const block = blocks.find((b) => b.id === id);
    return block ? blockSummary(block) : 'Block';
  };
  const row = (id: SectionId, handle?: ReactNode) => (
    <SectionRow
      key={id}
      id={id}
      theme={theme}
      selected={selected === id}
      onSelect={() => onSelect(id)}
      onChange={onChange}
      canEdit={canEdit}
      handle={handle}
    />
  );
  return (
    <div className="p-3">
      <h2 className="px-1 text-sm font-semibold">Home page</h2>
      <Group title="Header">
        {row('announcement')}
        {row('header')}
      </Group>
      <Group title="Template">
        {row('hero')}
        <ol aria-label="Homepage sections (drag to reorder)">
          {order.map((id, index) => (
            <li
              key={id}
              draggable={canEdit}
              onDragStart={() => setDragging(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragging !== null) move(dragging, index);
                setDragging(null);
              }}
              onDragEnd={() => setDragging(null)}
              className={dragging === index ? 'opacity-50' : ''}
            >
              {slotRow(
                id,
                canEdit ? (
                  <span className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => move(index, index - 1)}
                      disabled={index === 0}
                      className="rounded px-1 text-slate-300 hover:text-slate-700 disabled:invisible"
                      aria-label={`Move ${label(id)} up`}
                    >
                      <Icon name="arrowUp" className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, index + 1)}
                      disabled={index === order.length - 1}
                      className="rounded px-1 text-slate-300 hover:text-slate-700 disabled:invisible"
                      aria-label={`Move ${label(id)} down`}
                    >
                      <Icon name="arrowDown" className="h-3 w-3" />
                    </button>
                  </span>
                ) : undefined,
              )}
            </li>
          ))}
        </ol>
        {canEdit ? <BlockInserter onInsert={onInsert} full={blocks.length >= MAX_BLOCKS} /> : null}
      </Group>
      <Group title="Footer">{row('footer')}</Group>
      <p className="mt-4 px-1 text-xs leading-5 text-slate-500">
        Tip: click any part of the preview to edit it, drag rows to reorder, and use Add block for
        headings, images, banners, FAQs, videos and more.
      </p>
    </div>
  );
}

function BlockRow({
  block,
  selected,
  onSelect,
  handle,
}: {
  block: ThemeBlock;
  selected: boolean;
  onSelect: () => void;
  handle?: ReactNode;
}) {
  return (
    <div
      className={`group flex items-center gap-1 rounded-lg pr-1 ${
        selected ? 'bg-indigo-50 text-indigo-800' : 'hover:bg-slate-50'
      }`}
    >
      {handle}
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected ? 'true' : undefined}
        className={`flex min-w-0 flex-1 items-center gap-2 py-2 text-left text-sm ${handle ? '' : 'pl-2'}`}
      >
        <Icon name={BLOCK_DEFS[block.type].icon} className="h-4 w-4 shrink-0 text-indigo-400" />
        <span className="truncate">{blockSummary(block)}</span>
      </button>
    </div>
  );
}

/** "Add block": a searchable grid of block types, like a block editor's inserter. */
function BlockInserter({ onInsert, full }: { onInsert: (type: BlockType) => void; full: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const types = BLOCK_TYPES.filter(
    (type) =>
      !q ||
      BLOCK_DEFS[type].label.toLowerCase().includes(q) ||
      BLOCK_DEFS[type].description.toLowerCase().includes(q),
  );
  if (!open) {
    return (
      <button
        type="button"
        disabled={full}
        onClick={() => setOpen(true)}
        title={full ? 'A page can have up to 30 blocks' : undefined}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/40 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
      >
        <Icon name="plus" className="h-4 w-4" />
        Add block
      </button>
    );
  }
  return (
    <div className="mt-2 rounded-xl border border-slate-200 bg-white p-2 shadow-lg ring-1 ring-slate-900/5">
      <div className="flex items-center gap-1">
        <label htmlFor="block-search" className="sr-only">
          Search blocks
        </label>
        <input
          id="block-search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
            if (e.key === 'Enter' && types[0]) {
              onInsert(types[0]);
              setOpen(false);
              setQuery('');
            }
          }}
          placeholder="Search blocks"
          className="min-w-0 flex-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-indigo-400"
        />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
          aria-label="Close block list"
        >
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-2 max-h-[26rem] space-y-2 overflow-y-auto">
        {BLOCK_CATEGORIES.map((category) => {
          const inCategory = types.filter((type) => BLOCK_DEFS[type].category === category);
          if (inCategory.length === 0) return null;
          return (
            <div key={category}>
              <p className="px-1 pb-1 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                {category}
              </p>
              <div className="grid grid-cols-3 gap-1">
                {inCategory.map((type) => (
                  <button
                    key={type}
                    type="button"
                    title={BLOCK_DEFS[type].description}
                    onClick={() => {
                      onInsert(type);
                      setOpen(false);
                      setQuery('');
                    }}
                    className="flex flex-col items-center gap-1.5 rounded-lg px-1 py-2.5 text-center text-[11px] leading-tight font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-800"
                  >
                    <Icon name={BLOCK_DEFS[type].icon} className="h-5 w-5" />
                    {BLOCK_DEFS[type].label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        {types.length === 0 ? (
          <p className="py-3 text-center text-xs text-slate-500">No blocks found.</p>
        ) : null}
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <p className="px-1 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
        {title}
      </p>
      {children}
    </div>
  );
}

function SectionSettings({
  id,
  storeId,
  theme,
  onChange,
  canEdit,
}: {
  id: SectionId;
  storeId: string;
  theme: Theme;
  onChange: (next: Theme) => void;
  canEdit: boolean;
}) {
  const section = SECTIONS[id];
  const note = SECTION_NOTES[id];
  return (
    <div className="space-y-4 p-4">
      {section.visibility ? (
        <FieldControl
          field={{ type: 'toggle', key: section.visibility, label: 'Show this section' }}
          theme={theme}
          onChange={onChange}
          disabled={!canEdit}
        />
      ) : null}
      {section.fields.map((field, i) => (
        <FieldControl key={i} field={field} theme={theme} onChange={onChange} disabled={!canEdit} />
      ))}
      {note ? (
        <p className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
          {note.text}{' '}
          <Link
            href={`/s/${storeId}/${note.href}`}
            className="font-medium text-indigo-700 hover:underline"
          >
            {note.link}
          </Link>
        </p>
      ) : null}
      {isStyledSection(id) ? (
        <div className="-mx-4 -mb-4">
          <DesignSettings
            design={theme.settings.sectionStyles?.[id]}
            disabled={!canEdit}
            colors={{
              brand: theme.settings.brandColor,
              accent: theme.settings.accentColor,
              surface: theme.settings.surfaceColor,
            }}
            onApplyAll={(design) => onChange(styleEverywhere(theme, design))}
            onChange={(design) =>
              onChange({
                ...theme,
                settings: {
                  ...theme.settings,
                  sectionStyles: { ...(theme.settings.sectionStyles ?? {}), [id]: design },
                },
              })
            }
          />
        </div>
      ) : null}
    </div>
  );
}

function isStyledSection(id: SectionId): id is StyledSection {
  return (STYLED_SECTIONS as readonly string[]).includes(id);
}

/** The theme with one style on every homepage section and content block. */
function styleEverywhere(theme: Theme, design: SectionDesign): Theme {
  return {
    ...theme,
    settings: {
      ...theme.settings,
      sectionStyles: Object.fromEntries(STYLED_SECTIONS.map((id) => [id, design])),
      blocks: theme.settings.blocks.map((b) => ({ ...b, design })),
    },
  };
}

/**
 * "Ask AI": a prompt bar floating over the preview, like an assistant in the canvas. With the
 * store's own model (`rich`) it also takes reference photos and a link to a site to match.
 */
function AiBar({
  rich,
  onAsk,
}: {
  rich: boolean;
  onAsk: (prompt: string, images: File[], url: string) => Promise<string | null>;
}) {
  const [prompt, setPrompt] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [url, setUrl] = useState('');
  const [showLink, setShowLink] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => images.forEach((i) => URL.revokeObjectURL(i.preview)), [images]);

  const submit = async (text: string) => {
    const value = text.trim();
    if (value.length < 3 || busy) return;
    if (url.trim() && !/^https?:\/\/\S+$/i.test(url.trim())) {
      setError('Paste a full link starting with https://');
      return;
    }
    setBusy(true);
    setError(null);
    const failure = await onAsk(
      value,
      images.map((i) => i.file),
      url.trim(),
    );
    setBusy(false);
    if (failure) setError(failure);
    else {
      setPrompt('');
      setOpen(false);
      setImages([]);
      setUrl('');
      setShowLink(false);
    }
  };

  const addFiles = (files: FileList | null) => {
    const picked = [...(files ?? [])].filter((f) => /^image\/(png|jpe?g|webp)$/.test(f.type));
    const tooBig = picked.find((f) => f.size > 5 * 1024 * 1024);
    if (tooBig) {
      setError(`${tooBig.name} is larger than 5 MB.`);
      return;
    }
    setImages((current) =>
      [...current, ...picked.map((file) => ({ file, preview: URL.createObjectURL(file) }))].slice(
        0,
        3,
      ),
    );
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center px-6">
      <div className="pointer-events-auto w-full max-w-2xl">
        {open && !images.length && !showLink ? (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {AI_IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => submit(idea)}
                disabled={busy}
                className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-slate-700 shadow-sm ring-1 ring-slate-900/10 backdrop-blur hover:bg-white disabled:opacity-50"
              >
                {idea}
              </button>
            ))}
          </div>
        ) : null}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit(prompt);
          }}
          className="rounded-2xl bg-white/90 p-1.5 shadow-[0_12px_40px_-12px_rgb(15_23_42/0.45)] ring-1 ring-slate-900/10 backdrop-blur-xl"
        >
          {images.length || showLink ? (
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/70 px-2 pt-1 pb-2">
              {images.map((image, i) => (
                <span key={image.preview} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                  <img
                    src={image.preview}
                    alt={`Reference ${i + 1}`}
                    className="h-12 w-12 rounded-lg object-cover ring-1 ring-slate-900/10"
                  />
                  <button
                    type="button"
                    onClick={() => setImages((c) => c.filter((_, j) => j !== i))}
                    aria-label={`Remove reference image ${i + 1}`}
                    className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-slate-900 text-white"
                  >
                    <Icon name="close" className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {showLink ? (
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  type="url"
                  inputMode="url"
                  aria-label="Link to a site to take inspiration from"
                  placeholder="https://a-site-you-like.com"
                  className="h-9 min-w-48 flex-1 rounded-lg bg-slate-100 px-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
              ) : null}
            </div>
          ) : null}
          <div className="flex items-center gap-1.5 pl-2">
            <Icon name="sparkles" className="h-5 w-5 shrink-0 text-indigo-600" />
            <label htmlFor="ai-prompt" className="sr-only">
              Ask AI to design your theme
            </label>
            <input
              id="ai-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onFocus={() => setOpen(true)}
              maxLength={2000}
              disabled={busy}
              placeholder={
                rich
                  ? 'Describe your store… e.g. “festive saree shop, maroon and gold, elegant”'
                  : 'Ask AI to change your theme… e.g. “make it dark and elegant”'
              }
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
            />
            {rich ? (
              <>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  hidden
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  disabled={busy || images.length >= 3}
                  title="Add a reference photo (up to 3)"
                  aria-label="Add a reference photo"
                  className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40"
                >
                  <Icon name="image" className="h-[18px] w-[18px]" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowLink((v) => !v)}
                  disabled={busy}
                  title="Add a link to a site you like"
                  aria-label="Add a link"
                  aria-pressed={showLink}
                  className={`grid h-9 w-9 place-items-center rounded-xl hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40 ${
                    showLink ? 'bg-slate-100 text-indigo-700' : 'text-slate-500'
                  }`}
                >
                  <Icon name="link" className="h-[18px] w-[18px]" />
                </button>
              </>
            ) : null}
            <button
              type="submit"
              disabled={busy || prompt.trim().length < 3}
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm disabled:opacity-40"
            >
              {busy ? 'Designing…' : 'Ask AI'}
            </button>
          </div>
        </form>
        {error ? (
          <p
            role="alert"
            className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 ring-1 ring-red-200"
          >
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
