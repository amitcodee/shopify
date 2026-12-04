import { PageHeader } from '@/components/ui';
import { NewTicketForm } from './new-ticket-form';

export default async function NewTicketPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  return (
    <>
      <PageHeader
        title="New support ticket"
        back={{ href: `/s/${storeId}/support`, label: 'Help & support' }}
        description="Tell us what is happening and what you expected. Order numbers, links and screenshots help us answer faster."
      />
      <div className="max-w-3xl">
        <NewTicketForm storeId={storeId} />
      </div>
    </>
  );
}
