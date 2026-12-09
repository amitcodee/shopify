'use client';

import { MENU_MAX_CHILDREN, MENU_MAX_ITEMS } from '@repo/contracts';
import { type CSSProperties, Fragment, useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/components/icons';

/** One row of the builder: depth 0 is the menu bar, 1 a dropdown link, 2 a mega-menu column link. */
interface Row {
  id: string;
  depth: number;
  title: string;
  /** Destination select value: "home", "collection:summer", "url", "none", ... */
  target: string;
  url: string;
}

/** The saved shape the server action reads (from the hidden "items" field). */
export interface BuilderNode {
  title: string;
  target: string;
  url: string;
  children: BuilderNode[];
}

export interface TargetGroup {
  label: string;
  options: { value: string; label: string }[];
}

const MAX_DEPTH = 2;
let counter = 0;
const newId = () => `row-${++counter}`;

function flatten(nodes: BuilderNode[], depth = 0): Row[] {
  return nodes.flatMap((n) => [
    { id: newId(), depth, title: n.title, target: n.target, url: n.url },
    ...flatten(n.children, depth + 1),
  ]);
}

/** Rows back into a tree; rows deeper than their parent allows are lifted up one level. */
function toTree(rows: Row[]): BuilderNode[] {
  const root: BuilderNode[] = [];
  const stack: BuilderNode[][] = [root];
  for (const row of rows) {
    const depth = Math.min(row.depth, stack.length - 1);
    const node: BuilderNode = { title: row.title, target: row.target, url: row.url, children: [] };
    stack[depth]!.push(node);
    stack.length = depth + 1;
    stack.push(node.children);
  }
  return root;
}

/** Keeps every row at most one level below the row above it, and the first row on the bar. */
function normalize(rows: Row[]): Row[] {
  let previous = -1;
  return rows.map((row) => {
    const depth = Math.max(0, Math.min(row.depth, previous + 1, MAX_DEPTH));
    previous = depth;
    return depth === row.depth ? row : { ...row, depth };
  });
}

/** Index just past the row's own sub-links. */
function subtreeEnd(rows: Row[], index: number): number {
  let end = index + 1;
  while (end < rows.length && rows[end]!.depth > rows[index]!.depth) end++;
  return end;
}

/** Moves the row at `from` (with its sub-links) so it starts at `to` (an index in `rows`). */
function moveBlock(rows: Row[], from: number, to: number): Row[] {
  const end = subtreeEnd(rows, from);
  if (to >= from && to <= end) return rows;
  const block = rows.slice(from, end);
  const rest = [...rows.slice(0, from), ...rows.slice(end)];
  const at = to > from ? to - block.length : to;
  // The block takes the depth of the row it lands before (or stays when dropped at the end).
  const landing = rest[at];
  const shift = landing ? landing.depth - block[0]!.depth : 0;
  const moved = block.map((r) => ({ ...r, depth: r.depth + shift }));
  return normalize([...rest.slice(0, at), ...moved, ...rest.slice(at)]);
}

const inputClass =
  'h-9 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none disabled:bg-slate-50';

function IconButton({
  label,
  icon,
  onClick,
  disabled,
}: {
  label: string;
  icon: Parameters<typeof Icon>[0]['name'];
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-30"
    >
      <Icon name={icon} className="h-4 w-4" />
    </button>
  );
}

/**
 * Drag-and-drop menu editor. Drag a row by its handle (or focus the handle and use the arrow
 * keys) to reorder it; indent a row to put it in the dropdown of the row above. A dropdown link
 * with links of its own becomes a column of a mega menu.
 */
export function MenuBuilder({
  initial,
  targets,
  collections,
  allowDropdowns,
  disabled,
}: {
  initial: BuilderNode[];
  targets: TargetGroup[];
  collections: { title: string; handle: string }[];
  /** The footer lists links flat, so its builder stays one level deep. */
  allowDropdowns: boolean;
  disabled?: boolean;
}) {
  const [rows, setRows] = useState<Row[]>(() => normalize(flatten(initial)));
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  /** A row just added: its label field takes the focus. */
  const [focusId, setFocusId] = useState<string | null>(null);
  const listId = useId();
  const maxDepth = allowDropdowns ? MAX_DEPTH : 0;
  const topCount = rows.filter((r) => r.depth === 0).length;

  const listRef = useRef<HTMLOListElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // React resets the form after each submit, which would put every select back on its first
  // option; the builder holds its own state, so the reset is cancelled.
  useEffect(() => {
    const form = wrapRef.current?.closest('form');
    if (!form) return;
    const onReset = (e: Event) => e.preventDefault();
    form.addEventListener('reset', onReset);
    return () => form.removeEventListener('reset', onReset);
  }, []);

  /** Where a dragged row would land for a pointer at `y`: before a row, or past one's sub-links. */
  function dropIndex(y: number): number {
    const items = listRef.current?.querySelectorAll<HTMLElement>('li[data-row]') ?? [];
    for (const el of items) {
      const index = Number(el.dataset.row);
      const box = el.getBoundingClientRect();
      if (y < box.top + box.height / 2) return index;
    }
    return rows.length;
  }

  const update = (index: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const childCount = (index: number) => {
    const depth = rows[index]!.depth;
    let n = 0;
    for (let i = index + 1; i < rows.length && rows[i]!.depth > depth; i++) {
      if (rows[i]!.depth === depth + 1) n++;
    }
    return n;
  };

  /** The row this one sits under (its parent), if any. */
  const parentOf = (index: number) => {
    for (let i = index - 1; i >= 0; i--) if (rows[i]!.depth < rows[index]!.depth) return i;
    return -1;
  };

  function add(depth: number, at: number, row?: Partial<Row>) {
    const next: Row = { id: newId(), depth, title: '', target: 'home', url: '', ...row };
    setRows((rs) => normalize([...rs.slice(0, at), next, ...rs.slice(at)]));
    setFocusId(next.id);
    setNotice('');
  }

  function indent(index: number, by: number) {
    setRows((rs) => {
      const end = subtreeEnd(rs, index);
      return normalize(
        rs.map((r, i) =>
          i >= index && i < end
            ? { ...r, depth: Math.min(maxDepth, Math.max(0, r.depth + by)) }
            : r,
        ),
      );
    });
  }

  function remove(index: number) {
    setRows((rs) => normalize([...rs.slice(0, index), ...rs.slice(subtreeEnd(rs, index))]));
  }

  /** Moves a row up or down past its neighbour block (keyboard alternative to dragging). */
  function step(index: number, direction: -1 | 1) {
    setRows((rs) => {
      if (direction === -1) {
        let to = index - 1;
        while (to > 0 && rs[to]!.depth > rs[index]!.depth) to--;
        return to < 0 ? rs : moveBlock(rs, index, to);
      }
      const end = subtreeEnd(rs, index);
      if (end >= rs.length) return rs;
      return moveBlock(rs, index, subtreeEnd(rs, end));
    });
  }

  /** A dropdown of the merchant's own links: a heading with no link, and its first link. */
  function addDropdown() {
    const heading: Row = { id: newId(), depth: 0, title: '', target: 'none', url: '' };
    const first: Row = { id: newId(), depth: 1, title: '', target: 'home', url: '' };
    setRows((rs) => normalize([...rs, heading, first]));
    setFocusId(heading.id);
    setNotice('Name the dropdown, then choose where each link goes. Use “Sub-link” for more.');
  }

  const hasCollectionsDropdown = rows.some(
    (r) => r.depth > 0 && r.target.startsWith('collection:'),
  );

  function addCollectionsDropdown() {
    if (collections.length === 0) return;
    const shown = collections.slice(0, MENU_MAX_CHILDREN);
    setRows((rs) =>
      normalize([
        ...rs,
        { id: newId(), depth: 0, title: 'Shop', target: 'catalog', url: '' },
        ...shown.map((c) => ({
          id: newId(),
          depth: 1,
          title: c.title,
          target: `collection:${c.handle}`,
          url: '',
        })),
      ]),
    );
    setNotice(
      collections.length > shown.length
        ? `Added the first ${shown.length} collections (a dropdown holds ${MENU_MAX_CHILDREN}).`
        : 'Added a “Shop” dropdown with your collections.',
    );
  }

  const tree = toTree(rows.filter((r) => r.title.trim() !== ''));

  return (
    <div ref={wrapRef} className="space-y-3">
      <input type="hidden" name="items" value={JSON.stringify(tree)} />
      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
          No links yet. Add one below.
        </p>
      ) : (
        <ol ref={listRef} id={listId} className="space-y-1.5" aria-label="Menu links">
          {rows.map((row, index) => {
            const isDragging =
              dragging !== null && index >= dragging && index < subtreeEnd(rows, dragging);
            const parent = parentOf(index);
            const canIndent =
              row.depth < maxDepth && index > 0 && rows[index - 1]!.depth >= row.depth;
            const canAddChild =
              allowDropdowns && row.depth < MAX_DEPTH && childCount(index) < MENU_MAX_CHILDREN;
            const isHeading = row.target === 'none';
            return (
              <Fragment key={row.id}>
                {over === index && dragging !== null && !isDragging ? (
                  <li aria-hidden className="h-0.5 rounded bg-indigo-500" />
                ) : null}
                <li
                  style={{ '--depth': row.depth } as CSSProperties}
                  className={`ml-[calc(var(--depth)*0.75rem)] rounded-xl border bg-white p-2 transition-opacity sm:ml-[calc(var(--depth)*1.75rem)] ${
                    isDragging ? 'opacity-40' : ''
                  } ${row.depth > 0 ? 'border-slate-200' : 'border-slate-300'}`}
                  data-row={index}
                >
                  <div className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
                    <button
                      type="button"
                      disabled={disabled}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setDragging(index);
                        setOver(null);
                      }}
                      onPointerMove={(e) => {
                        if (dragging === null) return;
                        setOver(dropIndex(e.clientY));
                      }}
                      onPointerUp={() => {
                        if (dragging !== null && over !== null) {
                          setRows((rs) => moveBlock(rs, dragging, over));
                        }
                        setDragging(null);
                        setOver(null);
                      }}
                      onPointerCancel={() => {
                        setDragging(null);
                        setOver(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                          e.preventDefault();
                          step(index, e.key === 'ArrowUp' ? -1 : 1);
                        } else if (
                          allowDropdowns &&
                          (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
                        ) {
                          e.preventDefault();
                          indent(index, e.key === 'ArrowRight' ? 1 : -1);
                        }
                      }}
                      title="Drag to reorder (or use the arrow keys)"
                      aria-label={`Move ${row.title || 'link'}: arrow keys move it${allowDropdowns ? ', right and left nest it' : ''}`}
                      className="grid h-9 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 active:cursor-grabbing"
                    >
                      <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
                        <circle cx="7" cy="5" r="1.4" />
                        <circle cx="13" cy="5" r="1.4" />
                        <circle cx="7" cy="10" r="1.4" />
                        <circle cx="13" cy="10" r="1.4" />
                        <circle cx="7" cy="15" r="1.4" />
                        <circle cx="13" cy="15" r="1.4" />
                      </svg>
                    </button>
                    <input
                      aria-label="Label"
                      autoFocus={row.id === focusId}
                      value={row.title}
                      maxLength={60}
                      disabled={disabled}
                      placeholder={
                        row.depth === 0
                          ? isHeading
                            ? 'Dropdown name, e.g. Help'
                            : 'Label, e.g. Women'
                          : 'Label, e.g. Contact us'
                      }
                      onChange={(e) => update(index, { title: e.target.value })}
                      className={`${inputClass} sm:w-44 sm:flex-none ${row.depth === 0 ? 'font-medium' : ''}`}
                    />
                    <select
                      aria-label="Links to"
                      value={row.target}
                      disabled={disabled}
                      onChange={(e) => update(index, { target: e.target.value })}
                      className={`${inputClass} sm:flex-1`}
                    >
                      {targets.map((g) => (
                        <optgroup key={g.label} label={g.label}>
                          {g.options
                            .filter((o) => allowDropdowns || o.value !== 'none')
                            .map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                        </optgroup>
                      ))}
                    </select>
                    {row.target === 'url' ? (
                      <input
                        aria-label="Custom URL"
                        value={row.url}
                        maxLength={500}
                        disabled={disabled}
                        placeholder="/path or https://…"
                        onChange={(e) => update(index, { url: e.target.value })}
                        className={`${inputClass} sm:flex-1`}
                      />
                    ) : null}
                    {!disabled ? (
                      <span className="ml-auto flex shrink-0 items-center">
                        {allowDropdowns ? (
                          <>
                            <IconButton
                              label="Move out of the dropdown"
                              icon="chevronLeft"
                              disabled={row.depth === 0}
                              onClick={() => indent(index, -1)}
                            />
                            <IconButton
                              label={`Put in the dropdown of “${rows[index - 1]?.title || 'the link above'}”`}
                              icon="chevronRight"
                              disabled={!canIndent}
                              onClick={() => indent(index, 1)}
                            />
                            <button
                              type="button"
                              title={
                                row.depth === 0
                                  ? `Add a link to the dropdown of “${row.title || 'this link'}”`
                                  : `Add a link under “${row.title || 'this link'}” (a mega-menu column)`
                              }
                              disabled={!canAddChild}
                              onClick={() => add(row.depth + 1, subtreeEnd(rows, index))}
                              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-indigo-700 hover:bg-indigo-50 disabled:pointer-events-none disabled:opacity-30"
                            >
                              <Icon name="plus" className="h-3.5 w-3.5" />
                              {row.depth === 0 ? 'Sub-link' : 'Column link'}
                            </button>
                          </>
                        ) : null}
                        <IconButton label="Remove" icon="trash" onClick={() => remove(index)} />
                      </span>
                    ) : null}
                  </div>
                  {isHeading && childCount(index) === 0 ? (
                    <p className="mt-1.5 pl-9 text-xs text-amber-700">
                      A heading with no link needs links under it, or it is not shown.
                    </p>
                  ) : null}
                  {row.depth === 1 && childCount(index) > 0 && parent >= 0 ? (
                    <p className="mt-1.5 pl-9 text-xs text-slate-500">
                      Column of a mega menu under “{rows[parent]!.title || 'link'}”.
                    </p>
                  ) : null}
                </li>
              </Fragment>
            );
          })}
          {over === rows.length && dragging !== null ? (
            <li aria-hidden className="h-0.5 rounded bg-indigo-500" />
          ) : null}
        </ol>
      )}
      {!disabled ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={topCount >= MENU_MAX_ITEMS}
            onClick={() => add(0, rows.length)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-slate-400 px-3 text-sm font-medium text-slate-700 hover:border-slate-900 hover:text-slate-900 disabled:opacity-40"
          >
            <Icon name="plus" className="h-4 w-4" />
            Add link
          </button>
          {allowDropdowns ? (
            <button
              type="button"
              disabled={topCount >= MENU_MAX_ITEMS}
              onClick={addDropdown}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-indigo-400 px-3 text-sm font-medium text-indigo-700 hover:border-indigo-700 hover:bg-indigo-50 disabled:opacity-40"
            >
              <Icon name="plus" className="h-4 w-4" />
              Add dropdown
            </button>
          ) : null}
          {allowDropdowns && collections.length > 0 && !hasCollectionsDropdown ? (
            <button
              type="button"
              disabled={topCount >= MENU_MAX_ITEMS}
              onClick={addCollectionsDropdown}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-40"
            >
              <Icon name="collections" className="h-4 w-4" />
              Add a “Shop” dropdown of collections
            </button>
          ) : null}
          {notice ? (
            <span role="status" className="text-xs text-slate-600">
              {notice}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
