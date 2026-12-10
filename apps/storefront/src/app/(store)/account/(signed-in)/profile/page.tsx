import { requireAccount } from '@/lib/account';
import { getShop } from '@/lib/shop';
import { setReviewEmailsAction } from '../../actions';
import { logoutEverywhereAction } from '../actions';
import { PageHeading } from '../order-list';
import { PasswordForm, ProfileForm } from './forms';

export const metadata = { title: 'Profile & security', robots: { index: false, follow: false } };

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel p-5 sm:p-7">
      <h2 className="mb-5 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function ProfilePage() {
  const [{ account }, shop] = await Promise.all([requireAccount(), getShop()]);
  return (
    <>
      <PageHeading title="Profile & security" />
      <div className="space-y-6">
        <Card title="Personal information">
          <ProfileForm account={account} />
        </Card>

        <Card title="Password">
          <PasswordForm />
        </Card>

        {shop?.apps.productReviews.enabled ? (
          <Card title="Emails">
            <form
              action={setReviewEmailsAction.bind(null, !account.reviewEmails)}
              className="flex flex-wrap items-center justify-between gap-4"
            >
              <div className="text-sm">
                <p className="font-medium text-zinc-900">Review requests</p>
                <p className="mt-1 text-zinc-600">
                  {account.reviewEmails
                    ? 'After an order arrives we send one email asking how you liked it.'
                    : 'Turned off: we will not ask you to review your purchases.'}
                </p>
              </div>
              <button type="submit" className="btn btn-outline min-h-11 px-5 text-sm">
                {account.reviewEmails ? 'Turn off' : 'Turn back on'}
              </button>
            </form>
          </Card>
        ) : null}

        <Card title="Devices">
          <p className="text-sm text-zinc-600">
            Signed in on a phone or computer you don&rsquo;t recognise? Log out everywhere, then
            sign in again with your password.
          </p>
          <form action={logoutEverywhereAction} className="mt-5">
            <button type="submit" className="btn btn-outline min-h-11 px-5 text-sm">
              Log out of all devices
            </button>
          </form>
        </Card>
      </div>
    </>
  );
}
