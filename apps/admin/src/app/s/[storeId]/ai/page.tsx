import type { AiStatus } from '@repo/contracts';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/icons';
import { buttonClass, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { aiProvider } from '@repo/contracts';
import { InsightsChat } from './insights-chat';

export const metadata: Metadata = { title: 'AI insights' };

export default async function AiInsightsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const store = await getStore(storeId);
  if (!store.permissions.includes('analytics:read')) notFound();
  const status = await api<AiStatus>(`/admin/stores/${storeId}/ai`).catch(() => null);
  const provider = status?.connection ? aiProvider(status.connection.provider) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI insights"
        description="Ask about your sales, products, stock and customers. The assistant reads your store's numbers and answers in plain words."
      />
      {status?.insights && status.connection ? (
        <InsightsChat
          storeId={storeId}
          storeName={store.name}
          model={`${provider?.name ?? status.connection.provider} · ${status.connection.model}`}
        />
      ) : (
        <div className="rounded-xl border border-slate-200/90 bg-white p-8 text-center shadow-card">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
            <Icon name="sparkles" className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">Turn on AI insights</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
            {status?.connection
              ? 'Your AI model is connected. Turn on the AI insights app to chat about your store and get AI tools in the product editor.'
              : 'Connect your own AI model (ChatGPT, Claude, Gemini, Groq and more) in Apps, then turn on AI insights.'}
          </p>
          <a
            href={`/s/${storeId}/apps#aiInsights`}
            className={`${buttonClass('primary', 'md')} mt-5`}
          >
            Go to Apps
          </a>
        </div>
      )}
    </div>
  );
}
