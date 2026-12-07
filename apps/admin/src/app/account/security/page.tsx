import { TopBar } from '@/components/top-bar';
import { Badge, Card, PageHeader } from '@/components/ui';
import { getCurrentUser } from '@/lib/session';
import { TwoFactor } from './two-factor';

export const metadata = { title: 'Security' };

export default async function SecurityPage() {
  const user = await getCurrentUser();
  return (
    <>
      <TopBar user={user} />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <PageHeader title="Account security" back={{ href: '/stores', label: 'Your stores' }} />
        <Card
          title="Two-factor authentication"
          description="Ask for a one-time code as well as your password when you sign in."
          actions={user.twoFactorEnabled ? <Badge tone="green">On</Badge> : <Badge>Off</Badge>}
        >
          {user.platformRole !== 'NONE' && !user.twoFactorEnabled ? (
            <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">
              Platform staff must turn on two-factor authentication to use the platform console.
            </p>
          ) : null}
          <TwoFactor
            key={user.twoFactorMethod ?? 'off'}
            method={user.twoFactorMethod ?? (user.twoFactorEnabled ? 'totp' : null)}
            email={user.email}
          />
        </Card>
      </main>
    </>
  );
}
