import type { MarketingOverview } from '@repo/contracts';
import Link from 'next/link';
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  formatDateTime,
  linkClass,
  PageHeader,
  Table,
  Td,
} from '@/components/ui';
import { api } from '@/lib/api';
import { getCurrentUser } from '@/lib/session';
import { SmallAction } from '../../s/[storeId]/settings/small-action';
import { Stat } from '../parts';
import { stopCampaignAction } from './actions';
import { AUDIENCES } from './audiences';
import { CampaignForm, ReminderForm } from './campaign-form';

export const metadata = { title: 'Email marketing' };

const STATUS = {
  SENDING: { label: 'Sending', tone: 'blue' },
  SENT: { label: 'Finished', tone: 'green' },
  STOPPED: { label: 'Stopped', tone: 'gray' },
} as const;

export default async function PlatformMarketingPage() {
  const [me, data] = await Promise.all([
    getCurrentUser(),
    api<MarketingOverview>('/platform/marketing'),
  ]);
  const canSend = me.platformRole === 'SUPER_ADMIN';
  const n = (value: number) => value.toLocaleString('en-IN');

  return (
    <>
      <PageHeader
        title="Email marketing"
        description="Emails from MakeeShop to its own users and sales leads. Shoppers of your merchants' stores are never emailed from here: they shared their address with that store only."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Sent in the last 24 hours"
          value={n(data.sentToday)}
          hint={`Limit ${n(data.dailyLimit)} a day`}
        />
        <Stat label="Waiting to send" value={n(data.queued)} hint="Up to 20 go out each minute" />
        <Stat
          label="Checkout reminder"
          value={data.reminder.enabled ? 'On' : 'Off'}
          hint={`${n(data.reminder.sent)} sent so far`}
        />
        <Stat label="Unsubscribed" value={n(data.unsubscribed)} hint="Left out automatically" />
      </div>

      <div className="space-y-6">
        {canSend ? (
          <>
            <Card
              title="Checkout reminder"
              description="For people who open a plan checkout but do not pay."
            >
              <ReminderForm reminder={data.reminder} />
            </Card>
            <Card title="Send a campaign" description="Each group has its own ready-made email.">
              <CampaignForm audiences={data.audiences} />
              <p className="mt-4 text-sm text-slate-500">
                Add sales contacts in{' '}
                <Link href="/platform/leads" className={linkClass}>
                  Sales leads
                </Link>
                .
              </p>
            </Card>
          </>
        ) : (
          <Alert tone="info">Only a super admin can send marketing emails.</Alert>
        )}

        <section aria-labelledby="campaigns-title">
          <h2 id="campaigns-title" className="mb-3 text-base font-semibold text-slate-900">
            Past campaigns
          </h2>
          {data.campaigns.length === 0 ? (
            <EmptyState title="No campaigns sent yet" />
          ) : (
            <Table head={['Email', 'Group', 'Sent', 'Failed', 'Status', 'Started', '']}>
              {data.campaigns.map((c) => (
                <tr key={c.id}>
                  <Td className="font-medium text-slate-900">{c.subject}</Td>
                  <Td>{AUDIENCES[c.audience].label}</Td>
                  <Td className="tabular-nums">
                    {n(c.sent)} of {n(c.recipients)}
                  </Td>
                  <Td className="tabular-nums">{n(c.failed)}</Td>
                  <Td>
                    <Badge tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Badge>
                  </Td>
                  <Td>{formatDateTime(c.createdAt)}</Td>
                  <Td>
                    {canSend && c.status === 'SENDING' ? (
                      <SmallAction
                        action={stopCampaignAction.bind(null, c.id)}
                        label="Stop"
                        danger
                      />
                    ) : null}
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </section>
      </div>
    </>
  );
}
