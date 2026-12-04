import { type PlatformSupportAccess, SUPPORT_ACCESS_MINUTES } from '@repo/contracts';
import Link from 'next/link';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { Badge, buttonClass, Card, formatDateTime } from '@/components/ui';
import { endSupportAccessAction, startSupportAccessAction } from '../../actions';

/**
 * Support access to the store's admin. Super admins state a reason and get
 * SUPPORT_ACCESS_MINUTES of ADMIN-role access; the owner is emailed and both audit logs record it.
 */
export function SupportAccessCard({
  storeId,
  grants,
  userId,
  canAct,
  storeActive,
}: {
  storeId: string;
  grants: PlatformSupportAccess[];
  userId: string;
  canAct: boolean;
  storeActive: boolean;
}) {
  const mine = grants.find((g) => g.active && g.user?.id === userId);
  return (
    <Card
      title="Support access"
      description={`Open this store's admin for ${SUPPORT_ACCESS_MINUTES} minutes with admin rights (not owner). The owner gets an email, and every change is recorded under your name in the store's audit log.`}
    >
      {mine ? (
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="green">Active until {formatDateTime(mine.expiresAt)}</Badge>
          <Link href={`/s/${storeId}`} className={buttonClass('primary')}>
            Open store admin
          </Link>
          <form action={endSupportAccessAction.bind(null, storeId)}>
            <button type="submit" className={buttonClass('secondary')}>
              End access
            </button>
          </form>
        </div>
      ) : canAct && storeActive ? (
        <ActionForm action={startSupportAccessAction.bind(null, storeId)} className="space-y-3">
          <Field
            name="reason"
            label="Reason"
            hint="Shown to the store owner. For example: the ticket you are working on."
            required
            minLength={10}
            maxLength={500}
          />
          <SubmitButton>Open store admin</SubmitButton>
        </ActionForm>
      ) : (
        <p className="text-sm text-slate-500">
          {canAct
            ? 'Available while the store is active.'
            : 'Only super admins can open a store admin.'}
        </p>
      )}

      {grants.length ? (
        <ul className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-sm">
          {grants.map((g) => (
            <li key={g.id} className="py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-slate-900">
                  {g.user?.name ?? 'Deleted user'}{' '}
                  <span className="font-normal text-slate-500">{g.user?.email}</span>
                </span>
                {g.active ? (
                  <Badge tone="green">Active</Badge>
                ) : (
                  <span className="text-xs text-slate-500">
                    {g.endedAt ? `Ended ${formatDateTime(g.endedAt)}` : 'Expired'}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-slate-600">{g.reason}</p>
              <p className="text-xs text-slate-500">Started {formatDateTime(g.createdAt)}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
