import { type Policy, type StoreApps } from '@repo/contracts';
import { ActionForm, SubmitButton, TextAreaField } from '@/components/form';
import { Alert, Card, formatDateTime } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { savePolicyAction } from '../actions';
import { POLICY_STARTERS } from './policy-starters';
import { StarterButton } from './starter-button';

export default async function PoliciesPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const [store, policies, apps] = await Promise.all([
    getStore(storeId),
    api<Policy[]>(`/admin/stores/${storeId}/policies`),
    api<StoreApps>(`/admin/stores/${storeId}/apps`).catch(() => null),
  ]);
  const analytics = [
    apps?.tracking.googleAnalyticsId ? 'Google Analytics' : null,
    apps?.tracking.clarityId ? 'Microsoft Clarity' : null,
  ].filter((n): n is string => n !== null);
  const missing = policies.filter((p) => !p.body);
  const canWrite = store.permissions.includes('themes:write');

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600">
        Published policies are linked from your storefront footer and checkout. Leave a policy empty
        to remove it. Payment gateways usually ask for a refund, privacy and terms page before they
        approve a store.
      </p>
      <div
        className={`rounded-xl border px-4 py-3 text-sm ${
          missing.length === 0
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : 'border-amber-200 bg-amber-50 text-amber-900'
        }`}
      >
        <p className="font-medium">
          {missing.length === 0
            ? `All ${policies.length} legal pages are published.`
            : `${policies.length - missing.length} of ${policies.length} legal pages published.`}
        </p>
        {missing.length > 0 ? (
          <p className="mt-1">
            Still to write:{' '}
            {missing.map((p, i) => (
              <span key={p.kind}>
                {i > 0 ? ', ' : ''}
                <a href={`#policy-${p.kind}`} className="underline underline-offset-2">
                  {p.title}
                </a>
              </span>
            ))}
            .
          </p>
        ) : null}
        {analytics.length > 0 &&
        missing.some((p) => p.kind === 'cookies' || p.kind === 'privacy') ? (
          <p className="mt-1">
            Your store uses {analytics.join(' and ')}, so publish a Privacy policy and a Cookie
            policy that say so.
          </p>
        ) : null}
      </div>
      {canWrite && missing.length > 0 ? (
        <Alert tone="info">
          &ldquo;Fill in a starter&rdquo; adds a general outline. It is not legal advice: replace
          every part in [square brackets] with your own terms and read it through before saving,
          because saving publishes it.
        </Alert>
      ) : null}
      {policies.map((policy) => (
        <section key={policy.kind} id={`policy-${policy.kind}`} className="scroll-mt-20">
          <Card
            title={policy.title}
            description={
              policy.updatedAt
                ? `Live at /policies/${policy.kind} · updated ${formatDateTime(policy.updatedAt)}`
                : 'Not published'
            }
          >
            <ActionForm
              action={savePolicyAction.bind(null, storeId, policy.kind)}
              className="space-y-3"
            >
              <fieldset disabled={!canWrite}>
                <TextAreaField
                  name="body"
                  label={policy.title}
                  defaultValue={policy.body}
                  rows={8}
                  maxLength={50000}
                />
              </fieldset>
              {canWrite ? (
                <div className="flex items-center gap-2">
                  <SubmitButton variant="secondary">Save</SubmitButton>
                  {!policy.body ? (
                    <StarterButton
                      text={POLICY_STARTERS[policy.kind]({
                        name: store.name,
                        email: store.contactEmail,
                        currency: store.currency,
                        analytics,
                      })}
                    />
                  ) : null}
                </div>
              ) : null}
            </ActionForm>
          </Card>
        </section>
      ))}
    </div>
  );
}
