import type { MarketingLeadPage } from '@repo/contracts';
import { ActionForm, CheckboxField, Field, SubmitButton, TextAreaField } from '@/components/form';
import {
  Badge,
  Card,
  EmptyState,
  formatDateTime,
  PageHeader,
  Pagination,
  Table,
  Td,
} from '@/components/ui';
import { api } from '@/lib/api';
import { getCurrentUser } from '@/lib/session';
import { SmallAction } from '../../s/[storeId]/settings/small-action';
import { FilterBar, queryOf, SearchBox } from '../commerce-parts';
import { deleteLeadAction, importLeadsAction } from '../marketing/actions';
import { PeopleTabs } from '../people-tabs';

export const metadata = { title: 'Sales leads' };

const STATE = {
  lead: { label: 'Lead', tone: 'blue' },
  joined: { label: 'Joined MakeeShop', tone: 'green' },
  unsubscribed: { label: 'Unsubscribed', tone: 'gray' },
} as const;

export default async function PlatformLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { q, page } = await searchParams;
  const [me, leads] = await Promise.all([
    getCurrentUser(),
    api<MarketingLeadPage>('/platform/marketing/leads', {
      query: { q, page: Number(page) || 1 },
    }),
  ]);
  const canEdit = me.platformRole === 'SUPER_ADMIN';

  return (
    <>
      <PageHeader
        title="Sales leads"
        description="Contacts you uploaded. They are not users: a lead turns into Joined when they sign up with the same email."
      />
      <PeopleTabs active="leads" />
      {canEdit ? (
        <div className="mb-6">
          <Card
            title="Upload contacts"
            description="A CSV file with an email column, and name and phone if you have them. From Excel or Google Sheets, save or download as CSV."
          >
            <ActionForm action={importLeadsAction}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  name="file"
                  label="CSV file"
                  type="file"
                  accept=".csv,text/csv,text/plain"
                  hint="Up to 20,000 contacts"
                />
                <Field
                  name="source"
                  label="Where this list is from"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Delhi expo 2026"
                />
              </div>
              <TextAreaField
                name="pasted"
                label="Or paste contacts"
                rows={3}
                placeholder="asha@example.com, Asha Rao, 9800000000"
                hint="One per line: email, name, phone"
              />
              <CheckboxField
                name="consent"
                label="These people agreed to get emails from us"
                hint="Emailing bought or scraped lists can get your mail account blocked, which would also stop order and sign-in emails."
              />
              <SubmitButton>Upload contacts</SubmitButton>
            </ActionForm>
          </Card>
        </div>
      ) : null}

      <FilterBar action="/platform/leads" active={Boolean(q)}>
        <SearchBox defaultValue={q} placeholder="Email, name or list" label="Search leads" />
      </FilterBar>
      {leads.items.length === 0 ? (
        <EmptyState title={q ? 'No leads match this search' : 'No leads yet'} />
      ) : (
        <>
          <Table head={['Contact', 'Phone', 'List', 'Status', 'Added', '']}>
            {leads.items.map((l) => (
              <tr key={l.id}>
                <Td>
                  <span className="font-medium text-slate-900">{l.name ?? l.email}</span>
                  {l.name ? <p className="text-xs text-slate-500">{l.email}</p> : null}
                </Td>
                <Td>{l.phone ?? '—'}</Td>
                <Td>{l.source}</Td>
                <Td>
                  <Badge tone={STATE[l.state].tone}>{STATE[l.state].label}</Badge>
                </Td>
                <Td>{formatDateTime(l.createdAt)}</Td>
                <Td>
                  {canEdit ? (
                    <SmallAction action={deleteLeadAction.bind(null, l.id)} label="Remove" danger />
                  ) : null}
                </Td>
              </tr>
            ))}
          </Table>
          <Pagination
            page={leads.page}
            pageSize={leads.pageSize}
            total={leads.total}
            hrefFor={(n) => `/platform/leads${queryOf({ q, page: String(n) })}`}
          />
        </>
      )}
    </>
  );
}
