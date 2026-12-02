import type { PlatformUserDetail } from '@repo/contracts';
import Link from 'next/link';
import {
  Badge,
  Card,
  DescriptionList,
  EmptyState,
  formatDateTime,
  linkClass,
  PageHeader,
  Table,
  Td,
} from '@/components/ui';
import { api } from '@/lib/api';
import { getCurrentUser } from '@/lib/session';
import { SmallAction } from '../../../s/[storeId]/settings/small-action';
import { setUserDisabledAction } from '../../actions';
import { statusLabel, statusTone } from '../../parts';

export default async function PlatformUserPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const [me, u] = await Promise.all([
    getCurrentUser(),
    api<PlatformUserDetail>(`/platform/users/${userId}`),
  ]);
  const canAct = me.platformRole === 'SUPER_ADMIN' && me.id !== u.id;

  return (
    <>
      <PageHeader
        title={u.name}
        back={{ href: '/platform/users', label: 'Users' }}
        description={u.email}
        meta={
          <>
            {u.disabled ? <Badge tone="red">Disabled</Badge> : <Badge tone="green">Active</Badge>}
            {u.platformRole !== 'NONE' ? (
              <Badge tone="red">{u.platformRole.replace('_', ' ').toLowerCase()}</Badge>
            ) : null}
          </>
        }
        actions={
          canAct ? (
            <SmallAction
              action={setUserDisabledAction.bind(null, u.id, !u.disabled)}
              label={u.disabled ? 'Enable account' : 'Disable account'}
              danger={!u.disabled}
            />
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Account">
          <DescriptionList
            items={[
              { term: 'Email', detail: u.email },
              { term: 'Email verified', detail: u.emailVerified ? 'Yes' : 'No' },
              { term: 'Two-factor', detail: u.twoFactorEnabled ? 'On' : 'Off' },
              { term: 'Joined', detail: formatDateTime(u.createdAt) },
              {
                term: 'Last active',
                detail: u.lastActiveAt ? formatDateTime(u.lastActiveAt) : 'Never signed in',
              },
              {
                term: 'Failed sign-ins',
                detail: u.lockedUntil
                  ? `${u.failedLoginCount} (locked until ${formatDateTime(u.lockedUntil)})`
                  : String(u.failedLoginCount),
              },
              { term: 'API tokens', detail: String(u.apiTokens) },
            ]}
          />
        </Card>

        <Card title="Stores" flush>
          {u.stores.length === 0 ? (
            <EmptyState title="Not a member of any store" />
          ) : (
            <Table head={['Store', 'Role', 'Plan', 'Status']}>
              {u.stores.map((s) => (
                <tr key={s.id}>
                  <Td>
                    <Link href={`/platform/stores/${s.id}`} className={linkClass}>
                      {s.name}
                    </Link>
                    <p className="text-xs text-slate-500">{s.subdomain}</p>
                  </Td>
                  <Td>{statusLabel(s.role)}</Td>
                  <Td>
                    {s.plan}{' '}
                    <span className="text-xs text-slate-500">
                      ({statusLabel(s.subscriptionStatus).toLowerCase()})
                    </span>
                  </Td>
                  <Td>
                    <Badge tone={statusTone(s.status)}>{statusLabel(s.status)}</Badge>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Card title="Signed-in sessions" description="Sessions that have not expired." flush>
          {u.sessions.length === 0 ? (
            <EmptyState title="No active sessions" />
          ) : (
            <Table head={['Device', 'IP address', 'Last used', 'Started']}>
              {u.sessions.map((s, index) => (
                <tr key={`${s.createdAt}-${index}`}>
                  <Td className="text-xs">
                    <span className="block max-w-80 truncate" title={s.userAgent ?? undefined}>
                      {s.userAgent ?? '—'}
                    </span>
                  </Td>
                  <Td className="font-mono text-xs">{s.ipAddress ?? '—'}</Td>
                  <Td>{formatDateTime(s.lastUsedAt)}</Td>
                  <Td>{formatDateTime(s.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}
