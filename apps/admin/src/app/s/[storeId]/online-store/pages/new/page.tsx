import { getStore } from '@/lib/session';
import { Alert, Card } from '@/components/ui';
import { savePageAction } from '../../actions';
import { PageForm } from '../page-form';
import { PAGE_TEMPLATES } from '../page-templates';

export default async function NewPagePage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ template?: string }>;
}) {
  const { storeId } = await params;
  const { template: templateId } = await searchParams;
  const template = PAGE_TEMPLATES.find((t) => t.id === templateId);
  const store = template ? await getStore(storeId) : null;
  const initial =
    template && store
      ? {
          title: template.title,
          handle: template.handle,
          body: template.body({ name: store.name, email: store.contactEmail }),
          // An outline still has [placeholders]: keep it hidden until the merchant fills it in.
          published: false,
        }
      : undefined;
  return (
    <Card title={template ? `Add page: ${template.label}` : 'Add page'}>
      {template ? (
        <div className="mb-4">
          <Alert tone="info">
            Replace every part in [square brackets] with your own details, then tick &ldquo;Visible
            on storefront&rdquo;.
          </Alert>
        </div>
      ) : null}
      <PageForm
        page={null}
        initial={initial}
        canWrite
        action={savePageAction.bind(null, storeId, null)}
      />
    </Card>
  );
}
