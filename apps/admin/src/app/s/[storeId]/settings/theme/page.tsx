import {
  findThemeTemplate,
  type PremiumTemplate,
  parseTheme,
  type StoreOverview,
  THEME_TEMPLATES,
  type Theme,
  type ThemeLibrary,
} from '@repo/contracts';
import Link from 'next/link';
import { Icon } from '@/components/icons';
import { buttonClass, Card } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { storefrontUrlFor } from '@/lib/storefront';
import { applyTemplateAction } from '../commerce-actions';
import { CustomizeForm } from './customize-form';
import { MyThemes } from './my-themes';
import { TemplateGallery } from './template-gallery';
import { StorePreview } from '../../../../stores/store-preview';

type Tab = 'templates' | 'mine' | 'customize';

export default async function ThemePage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ storeId }, { tab: rawTab }] = await Promise.all([params, searchParams]);
  const tab: Tab = rawTab === 'customize' || rawTab === 'mine' ? rawTab : 'templates';
  const [store, saved, overview, premium, library] = await Promise.all([
    getStore(storeId),
    api<Theme>(`/admin/stores/${storeId}/theme`),
    api<StoreOverview[]>('/admin/stores/overview'),
    api<PremiumTemplate[]>(`/admin/stores/${storeId}/premium-templates`).catch(() => null),
    api<ThemeLibrary>(`/admin/stores/${storeId}/themes`),
  ]);
  const photos = overview.find((item) => item.id === storeId)?.photos ?? [];
  const liveSaved = library.themes.find((t) => t.live);
  // Fills defaults for any field the stored theme predates, so every control has a value.
  const theme = parseTheme(saved.preset, saved.settings);
  const canEdit = store.permissions.includes('themes:write');
  const s = theme.settings;
  const current = findThemeTemplate(s.template);
  const storefrontUrl = storefrontUrlFor(store.subdomain);
  const base = `/s/${storeId}/settings/theme`;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:p-5">
        <div className="w-full shrink-0 overflow-hidden rounded-lg border border-slate-200 shadow-xs sm:w-60">
          <StorePreview
            store={{
              name: store.name,
              theme,
              photos: overview.find((item) => item.id === storeId)?.photos ?? [],
            }}
            address={storefrontUrlFor(store.subdomain)}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Current theme · live
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">
            {liveSaved ? liveSaved.name : current ? current.name : 'Custom theme'}
          </h2>
          <p className="text-sm text-slate-500">
            {liveSaved
              ? 'One of your own themes'
              : current
                ? `${current.industryLabel} · ${current.styleLabel}`
                : 'Your own combination of colors, fonts and layout.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`${base}/editor`} className={buttonClass('primary', 'sm')}>
              <Icon name="palette" className="-ml-0.5 h-4 w-4" />
              {canEdit ? 'Customize in editor' : 'Open editor'}
            </Link>
            <a
              href={storefrontUrl}
              target="_blank"
              rel="noreferrer"
              className={buttonClass('secondary', 'sm')}
            >
              <Icon name="external" className="-ml-0.5 h-4 w-4 text-slate-500" />
              View storefront
            </a>
          </div>
        </div>
      </section>

      <nav
        aria-label="Theme"
        className="flex gap-0.5 rounded-lg bg-slate-900/[0.045] p-0.5 sm:w-fit"
      >
        {(
          [
            ['templates', 'Templates'],
            ['mine', 'My themes'],
            ['customize', 'Customize'],
          ] as const
        ).map(([id, label]) => (
          <Link
            key={id}
            href={`${base}?tab=${id}`}
            aria-current={tab === id ? 'page' : undefined}
            className={`flex-1 rounded-md px-4 py-1.5 text-center text-sm font-medium transition-colors sm:flex-none ${
              tab === id
                ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-900/[0.06]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tab === 'mine' ? (
        <Card
          title="My themes"
          description="Your own designs, built from blocks in the editor. Changes save into the theme as you edit; publish one to put it on your store."
        >
          <MyThemes
            storeId={storeId}
            allowed={library.allowed}
            canEdit={canEdit}
            themes={library.themes.map(({ id, name, updatedAt, live, editing }) => ({
              id,
              name,
              updatedAt,
              live,
              editing,
            }))}
            previews={Object.fromEntries(
              library.themes.map((t) => [
                t.id,
                <StorePreview
                  key={t.id}
                  store={{ name: store.name, theme: t, photos }}
                  address={storefrontUrl}
                />,
              ]),
            )}
            templates={THEME_TEMPLATES.map(({ id, name, industryLabel }) => ({
              id,
              name,
              industryLabel,
            }))}
          />
        </Card>
      ) : tab === 'templates' ? (
        <Card
          title="Template store"
          description={`Pick a starting design for your industry. Applying a template changes colors, fonts and layout; your homepage text stays. ${premium?.some((p) => p.includedInPlan) ? 'Your plan includes every premium design.' : 'Premium designs are a one-time purchase per store, or all included on the Pro plan; preview any of them free.'}`}
        >
          <TemplateGallery
            storeId={storeId}
            premium={premium}
            currentTemplate={s.template}
            storefrontUrl={storefrontUrl}
            applyAction={canEdit ? applyTemplateAction.bind(null, storeId) : undefined}
          />
        </Card>
      ) : (
        <div className="max-w-3xl">
          <Card
            title="Customize"
            description="Fine-tune every part of your storefront's look. Changes are live on save."
          >
            <CustomizeForm storeId={storeId} theme={theme} canEdit={canEdit} />
          </Card>
        </div>
      )}
    </div>
  );
}
