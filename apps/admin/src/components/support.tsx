import {
  SUPPORT_CATEGORIES,
  SUPPORT_FILE_TYPES,
  SUPPORT_MAX_FILES,
  type SupportMessage,
  type SupportPriority,
  type SupportStatus,
} from '@repo/contracts';
import { Badge, formatDateTime } from '@/components/ui';

const STATUS: Record<SupportStatus, { label: string; tone: 'blue' | 'yellow' | 'green' | 'gray' }> =
  {
    OPEN: { label: 'Open', tone: 'blue' },
    PENDING: { label: 'Awaiting reply', tone: 'yellow' },
    RESOLVED: { label: 'Resolved', tone: 'green' },
    CLOSED: { label: 'Closed', tone: 'gray' },
  };

/** Status as the merchant reads it: "Open" means support has it, "Awaiting reply" means them. */
export function TicketStatusBadge({ status, staff }: { status: SupportStatus; staff?: boolean }) {
  const s = STATUS[status];
  const label =
    status === 'OPEN' && !staff
      ? 'With support'
      : status === 'PENDING' && staff
        ? 'Waiting on merchant'
        : s.label;
  return <Badge tone={s.tone}>{label}</Badge>;
}

export const PRIORITY_OPTIONS: { value: SupportPriority; label: string }[] = [
  { value: 'LOW', label: 'Low' },
  { value: 'NORMAL', label: 'Normal' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' },
];

export function TicketPriorityBadge({ priority }: { priority: SupportPriority }) {
  if (priority === 'NORMAL') return null;
  const tone = priority === 'URGENT' ? 'red' : priority === 'HIGH' ? 'yellow' : 'gray';
  return <Badge tone={tone}>{PRIORITY_OPTIONS.find((p) => p.value === priority)?.label}</Badge>;
}

export const CATEGORY_OPTIONS = SUPPORT_CATEGORIES.map((c) => ({ value: c.key, label: c.label }));
export const categoryLabel = (key: string) =>
  SUPPORT_CATEGORIES.find((c) => c.key === key)?.label ?? key;

function fileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** File picker for ticket attachments (the API checks types and sizes again). */
export function AttachmentInput() {
  return (
    <div>
      <label htmlFor="support-files" className="block text-sm font-medium text-slate-800">
        Attachments <span className="font-normal text-slate-500">(optional)</span>
      </label>
      <input
        id="support-files"
        type="file"
        name="files"
        multiple
        accept={[...SUPPORT_FILE_TYPES, '.txt', '.csv', '.log'].join(',')}
        aria-describedby="support-files-hint"
        className="mt-1.5 block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-800 hover:file:bg-slate-200"
      />
      <p id="support-files-hint" className="mt-1 text-xs text-slate-500">
        Up to {SUPPORT_MAX_FILES} files, 5 MB each: screenshots (PNG, JPEG, WebP, GIF), PDF, or
        text/CSV.
      </p>
    </div>
  );
}

/**
 * A ticket's conversation. `staff` shows internal notes and who answered; merchants see support
 * replies as "Platform support".
 */
export function SupportThread({
  messages,
  attachmentHref,
  staff,
}: {
  messages: SupportMessage[];
  attachmentHref: (attachmentId: string) => string;
  staff?: boolean;
}) {
  return (
    <ol className="space-y-4">
      {messages.map((m) => {
        const who = m.fromStaff
          ? staff
            ? `${m.author?.name ?? 'Deleted user'} (support)`
            : 'Platform support'
          : (m.author?.name ?? 'Deleted user');
        return (
          <li
            key={m.id}
            className={`rounded-xl border px-4 py-3.5 ${
              m.internal
                ? 'border-amber-200 bg-amber-50'
                : m.fromStaff
                  ? 'border-indigo-100 bg-indigo-50/60'
                  : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2 font-semibold text-slate-900">
                {who}
                {m.internal ? <Badge tone="yellow">Internal note</Badge> : null}
              </span>
              <time dateTime={m.createdAt} className="text-xs text-slate-500">
                {formatDateTime(m.createdAt)}
              </time>
            </div>
            <p className="mt-2 text-sm leading-6 break-words whitespace-pre-wrap text-slate-800">
              {m.body}
            </p>
            {m.attachments.length ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {m.attachments.map((a) => (
                  <li key={a.id}>
                    <a
                      href={attachmentHref(a.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-300 hover:text-slate-900"
                    >
                      <span className="max-w-[16rem] truncate">{a.filename}</span>
                      <span className="text-slate-400">{fileSize(a.size)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
