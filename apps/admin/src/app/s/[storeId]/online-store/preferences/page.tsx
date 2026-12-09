import type { StoreApps, StorefrontAccess } from '@repo/contracts';
import { ActionForm, CheckboxField, Field, SubmitButton, TextAreaField } from '@/components/form';
import { Alert, Card } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { storefrontUrlFor } from '@/lib/storefront';
import { savePreferencesAction } from '../actions';
import { ShareImageField } from './share-image-field';

function Steps({ children }: { children: React.ReactNode }) {
  return (
    <ol className="list-decimal space-y-1 rounded-lg bg-slate-50 py-3 pr-3 pl-8 text-sm text-slate-700">
      {children}
    </ol>
  );
}

const linkClass = 'font-medium text-indigo-700 underline underline-offset-2';

export default async function PreferencesPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  const [store, apps, access] = await Promise.all([
    getStore(storeId),
    api<StoreApps>(`/admin/stores/${storeId}/apps`),
    api<StorefrontAccess>(`/admin/stores/${storeId}/storefront-access`).catch(() => null),
  ]);
  const canWrite = store.permissions.includes('themes:write');
  const url = storefrontUrlFor(store.subdomain).replace(/\/$/, '');
  const { seo, tracking } = apps;
  const tracked = Boolean(tracking.googleAnalyticsId || tracking.clarityId);
  const previewTitle = seo.homeTitle || store.name;
  const previewDescription = seo.homeDescription || `Shop ${store.name}`;

  return (
    <ActionForm action={savePreferencesAction.bind(null, storeId)} className="space-y-6">
      {access?.enabled ? (
        <Alert tone="warning">
          Your store is password protected, so search engines cannot see it yet and the sitemap is
          empty. Remove the password (Online store → Password) when you launch.
        </Alert>
      ) : null}
      <fieldset disabled={!canWrite} className="space-y-6">
        <Card
          title="Home page in search results"
          description="The title and description Google and Bing show for your store. Products, collections, pages and blog posts have their own SEO fields."
        >
          <div className="max-w-2xl space-y-4">
            <div className="rounded-lg border border-slate-200 p-4" aria-label="Search preview">
              <p className="truncate text-xs text-slate-500">{url.replace(/^https?:\/\//, '')}</p>
              <p className="truncate text-lg text-[#1a0dab]">{previewTitle}</p>
              <p className="line-clamp-2 text-sm text-slate-600">{previewDescription}</p>
              <p className="mt-2 text-xs text-slate-400">Preview of the saved text</p>
            </div>
            <Field
              name="seo.homeTitle"
              label="Home page title"
              defaultValue={seo.homeTitle}
              maxLength={70}
              placeholder={store.name}
              hint="Up to 70 characters, e.g. “Handmade cotton kurtis | Free delivery across India”. Empty uses your store name."
            />
            <TextAreaField
              name="seo.homeDescription"
              label="Home page meta description"
              defaultValue={seo.homeDescription}
              maxLength={320}
              rows={3}
              hint="About 150–160 characters: what you sell and why buy from you."
            />
            <ShareImageField storeId={storeId} defaultValue={seo.shareImageUrl} />
          </div>
        </Card>

        <Card
          title="Google Search Console and Bing"
          description="Prove you own the store so you can see searches, fix problems and submit your sitemap."
        >
          <div className="max-w-2xl space-y-4">
            <div className="grid gap-2 text-sm sm:grid-cols-2">
              <p>
                Sitemap:{' '}
                <a
                  href={`${url}/sitemap.xml`}
                  target="_blank"
                  rel="noreferrer"
                  className={linkClass}
                >
                  {url.replace(/^https?:\/\//, '')}/sitemap.xml
                </a>
              </p>
              <p>
                Robots:{' '}
                <a
                  href={`${url}/robots.txt`}
                  target="_blank"
                  rel="noreferrer"
                  className={linkClass}
                >
                  /robots.txt
                </a>
              </p>
            </div>
            <p className="text-xs text-slate-500">
              Both are made for you and stay up to date: the sitemap lists your published products,
              collections, pages, blog posts and policies; robots.txt keeps cart, checkout and
              account pages out of search.
            </p>
            <Steps>
              <li>
                Open{' '}
                <a
                  href="https://search.google.com/search-console"
                  target="_blank"
                  rel="noreferrer"
                  className={linkClass}
                >
                  Google Search Console
                </a>
                , add a property, choose <strong>URL prefix</strong> and enter {url}.
              </li>
              <li>
                Choose <strong>HTML tag</strong>, copy it and paste it below (the whole tag is
                fine), then save.
              </li>
              <li>Back in Search Console, click Verify.</li>
              <li>
                Open Sitemaps and submit <code>sitemap.xml</code>.
              </li>
            </Steps>
            <Field
              name="seo.googleVerification"
              label="Google Search Console HTML tag"
              defaultValue={seo.googleVerification}
              maxLength={300}
              placeholder='<meta name="google-site-verification" content="…" />'
            />
            <Field
              name="seo.bingVerification"
              label="Bing Webmaster Tools meta tag"
              defaultValue={seo.bingVerification}
              maxLength={300}
              placeholder='<meta name="msvalidate.01" content="…" />'
              hint={
                <>
                  In{' '}
                  <a
                    href="https://www.bing.com/webmasters"
                    target="_blank"
                    rel="noreferrer"
                    className={linkClass}
                  >
                    Bing Webmaster Tools
                  </a>
                  , add your site, choose “HTML Meta Tag” and paste it here. Bing can also import a
                  site verified in Google Search Console.
                </>
              }
            />
          </div>
        </Card>

        <Card
          title="Analytics"
          description="See visitors, sources and sales in Google Analytics, and recordings and heatmaps in Microsoft Clarity. Both are free."
        >
          <div className="max-w-2xl space-y-4">
            <Field
              name="tracking.googleAnalyticsId"
              label="Google Analytics 4 Measurement ID"
              defaultValue={tracking.googleAnalyticsId}
              maxLength={2000}
              placeholder="G-XXXXXXXXXX"
              hint={
                <>
                  In{' '}
                  <a
                    href="https://analytics.google.com"
                    target="_blank"
                    rel="noreferrer"
                    className={linkClass}
                  >
                    Google Analytics
                  </a>
                  : Admin → Data streams → Web → your stream. Copy the Measurement ID (or paste the
                  whole Google tag).
                </>
              }
            />
            <Field
              name="tracking.clarityId"
              label="Microsoft Clarity Project ID"
              defaultValue={tracking.clarityId}
              maxLength={2000}
              placeholder="abcd1234ef"
              hint={
                <>
                  In{' '}
                  <a
                    href="https://clarity.microsoft.com"
                    target="_blank"
                    rel="noreferrer"
                    className={linkClass}
                  >
                    Microsoft Clarity
                  </a>
                  : Settings → Overview → Project ID (or paste the whole tracking code).
                </>
              }
            />
            <Alert tone="info">
              These tools load only after a shopper clicks “Accept” on your cookie banner, and the
              choice is saved in their browser. A “Cookie settings” link in your footer lets them
              change it. Mention them in your Privacy and Cookie policies (Online store → Policies
              has a starter that does).
            </Alert>
          </div>
        </Card>

        <Card
          title="Cookie banner"
          description={
            tracked
              ? 'Your store uses analytics, so shoppers are always asked to accept or reject analytics cookies.'
              : 'Your store only uses essential cookies (cart, sign-in, checkout). A notice is optional.'
          }
        >
          <div className="max-w-2xl space-y-4">
            <CheckboxField
              name="cookieNotice.enabled"
              label={
                tracked
                  ? 'Show the cookie banner (always on while analytics are added)'
                  : 'Show a cookie notice'
              }
              defaultChecked={apps.cookieNotice.enabled || tracked}
            />
            <TextAreaField
              name="cookieNotice.message"
              label="Banner text"
              defaultValue={apps.cookieNotice.message}
              maxLength={200}
              rows={2}
            />
          </div>
        </Card>
      </fieldset>
      {canWrite ? <SubmitButton>Save preferences</SubmitButton> : null}
    </ActionForm>
  );
}
