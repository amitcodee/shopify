import type { Policy } from '@repo/contracts';
import { ActionForm, SubmitButton, TextAreaField } from '@/components/form';
import { Alert, Card, formatDateTime } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { savePolicyAction } from '../actions';
import { POLICY_STARTERS } from './policy-starters';
import { StarterButton } from './starter-button';

export default async function PoliciesPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const [store, policies] = await Promise.all([
    getStore(storeId),
    api<Policy[]>(`/admin/stores/${storeId}/policies`),
  ]);
  const canWrite = store.permissions.includes('themes:write');

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600">
        Published policies are linked from your storefront footer and checkout. Leave a policy empty
        to remove it. Payment gateways usually ask for a refund, privacy and terms page before they
        approve a store.
      </p>
      {canWrite && policies.some((p) => !p.body) ? (
        <Alert tone="info">
          &ldquo;Fill in a starter&rdquo; adds a general outline. It is not legal advice: replace
          every part in [square brackets] with your own terms and read it through before saving,
          because saving publishes it.
        </Alert>
      ) : null}
      {policies.map((policy) => (
        <Card
          key={policy.kind}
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
                    })}
                  />
                ) : null}
              </div>
            ) : null}
          </ActionForm>
        </Card>
      ))}
    </div>
  );
}
