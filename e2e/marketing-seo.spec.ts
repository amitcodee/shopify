import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const sellingGuideSlugs = [
  'what-is-make-e-shop',
  'sell-clothes-online-india',
  'domain-vs-hosting-online-store',
  'product-photography-phone',
  'inventory-management-small-online-store',
];

test('selling guides are discoverable, readable without JavaScript and consistent across formats', async ({
  browser,
  baseURL,
  request,
}) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  const sitemapXml = await sitemap.text();
  const feed = await request.get('/blog/feed.xml');
  expect(feed.status()).toBe(200);
  const feedXml = await feed.text();
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  const internalLinks = new Set<string>();
  const titles = new Set<string>();
  try {
    await page.goto('/blog');
    for (const slug of sellingGuideSlugs) {
      await expect(page.locator(`h2 a[href="/blog/${slug}"]`)).toBeVisible();
    }
    for (const slug of sellingGuideSlugs) {
      const path = `/blog/${slug}`;
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      const title = await page.locator('h1').innerText();
      expect(titles.has(title)).toBe(false);
      titles.add(title);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(new URL(canonical!).pathname).toBe(path);
      await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
      const image = await page.locator('meta[property="og:image"]').getAttribute('content');
      expect(new URL(image!).pathname).toMatch(/^\/media\/marketing\/.+\.webp$/);
      const imageResponse = await request.get(new URL(image!).pathname);
      expect(imageResponse.status()).toBe(200);
      const graph = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
        nodes.flatMap((node) => {
          const data = JSON.parse(node.textContent ?? '{}');
          return data['@graph'] ?? [data];
        }),
      );
      const article = graph.find((item) => item['@type'] === 'BlogPosting');
      expect(article.headline).toBe(title);
      expect(article.image).toContain(image);
      await expect(page.locator('a[rel="author"]')).toHaveText(article.author.name);
      await expect(page.locator('a[rel="author"]')).toHaveAttribute(
        'href',
        new URL(article.author.url).pathname,
      );
      await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute(
        'content',
        article.datePublished,
      );
      await expect(page.locator('meta[property="article:modified_time"]')).toHaveAttribute(
        'content',
        article.dateModified,
      );
      expect(sitemapXml).toContain(
        `<loc>${canonical}</loc>\n<lastmod>${article.dateModified}</lastmod>`,
      );
      expect(feedXml).toContain(`<link>${canonical}</link>`);
      const markdown = await request.get(`${path}/index.md`);
      expect(markdown.status()).toBe(200);
      expect(markdown.headers().link).toBe(`<${canonical}>; rel="canonical"`);
      expect(await markdown.text()).toContain(`# ${title}`);
      expect(await markdown.text()).toContain('By [Make E Shop]');
      const faq = graph.find((item) => item['@type'] === 'FAQPage');
      for (const [index, question] of faq.mainEntity.entries()) {
        const item = page.locator('#faq details').nth(index);
        await expect(item.locator('summary')).toContainText(question.name);
        await item.locator('summary').click();
        await expect(item.locator('p')).toBeVisible();
        await expect(item.locator('p')).toHaveText(question.acceptedAnswer.text);
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      for (const href of await page
        .locator('article a[href^="/"]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href')!)))
        internalLinks.add(href);
    }
    for (const path of internalLinks) {
      expect((await request.get(path)).status(), `Broken guide link: ${path}`).toBe(200);
    }
    expect((await request.get('/blog/not-a-real-selling-guide')).status()).toBe(404);
    expect((await request.get('/blog/not-a-real-selling-guide/index.md')).status()).toBe(404);
  } finally {
    await context.close();
  }
});

// Can run with the full E2E stack or the isolated marketing config (no database needed).
test.use({ baseURL: process.env.MARKETING_TEST_URL ?? 'http://localhost:3210' });

test('marketing pages have consistent search, social and entity metadata', async ({ page }) => {
  const paths = [
    '/',
    '/shopify-alternative-india',
    '/pricing',
    '/features/gst-invoicing',
    '/about',
    '/blog',
    '/blog/answer-engine-optimization-ecommerce',
  ];
  const titles = new Set<string>();
  for (const path of paths) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-IN');
    await expect(page.locator('h1')).toHaveCount(1);
    const title = await page.title();
    // Titles that fit in Google's ~60 characters carry the brand; longer ones drop it.
    if (title.length > 60) expect(title).not.toContain('| Make E Shop');
    else expect(title).toContain('Make E Shop');
    expect(titles.has(title)).toBe(false);
    titles.add(title);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(new URL(canonical!).pathname).toBe(path);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical!);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description!.length).toBeGreaterThan(70);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
      'content',
      description!,
    );
    await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute(
      'content',
      description!,
    );
    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('content')).join(','));
    expect(robots).not.toContain('noindex');
    const entities = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
      nodes.flatMap((node) => {
        const data = JSON.parse(node.textContent ?? '{}');
        return (Array.isArray(data) ? data : [data]).flatMap((entry) => entry['@graph'] ?? [entry]);
      }),
    );
    expect(entities.find((entity) => entity['@type'] === 'Organization')?.name).toBe('Make E Shop');
    expect(entities.find((entity) => entity['@type'] === 'WebSite')?.alternateName).toContain(
      'MakeeShop',
    );
    expect(
      entities.some((entity) => entity.url === canonical && entity.description === description),
    ).toBe(true);
    if (path !== '/') {
      const breadcrumb = entities.find((entity) => entity['@type'] === 'BreadcrumbList');
      expect(breadcrumb.itemListElement.at(-1).item).toBe(canonical);
    }
  }
});

test('FAQ schema exactly describes the answers visitors can read', async ({ page }) => {
  await page.goto('/shopify-alternative-india');
  const questions = await page
    .locator('#faq script[type="application/ld+json"]')
    .evaluate((node) => JSON.parse(node.textContent ?? '{}').mainEntity);
  expect(questions.length).toBeGreaterThan(3);
  for (const question of questions) {
    const item = page
      .locator('#faq details')
      .filter({ has: page.getByText(question.name, { exact: true }) });
    await expect(item.locator('summary')).toHaveText(question.name);
    await expect(item.locator('p')).toHaveText(question.acceptedAnswer.text);
  }
  await expect(page.getByRole('link', { name: 'India pricing', exact: true })).toHaveAttribute(
    'href',
    'https://www.shopify.com/in/pricing',
  );
});

test('marketing blog articles publish canonical HTML, Markdown and RSS copies', async ({
  page,
  request,
}) => {
  const index = await page.goto('/blog');
  expect(index?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Practical guides');
  await expect(
    page.getByRole('link', {
      name: 'AEO, GEO and AI Search for Ecommerce: A Useful Content Guide',
    }),
  ).toHaveAttribute('href', '/blog/answer-engine-optimization-ecommerce');

  const articlePath = '/blog/answer-engine-optimization-ecommerce';
  const response = await page.goto(articlePath);
  expect(response?.status()).toBe(200);
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(new URL(canonical!).pathname).toBe(articlePath);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
  await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute(
    'href',
    `${canonical}/index.md`,
  );
  const schema = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
    nodes.flatMap((node) => {
      const data = JSON.parse(node.textContent ?? '{}');
      return data['@graph'] ?? [data];
    }),
  );
  expect(schema.find((entity) => entity['@type'] === 'BlogPosting')?.headline).toBe(
    'AEO, GEO and AI Search for Ecommerce: A Useful Content Guide',
  );
  const faq = schema.find((entity) => entity['@type'] === 'FAQPage');
  expect(faq.mainEntity.length).toBeGreaterThan(0);
  for (const [index, question] of faq.mainEntity.entries()) {
    const item = page.locator('#faq details').nth(index);
    await expect(item.locator('summary')).toContainText(question.name);
    await item.locator('summary').click();
    await expect(item.locator('p')).toHaveText(question.acceptedAnswer.text);
  }

  const markdown = await request.get(`${articlePath}/index.md`);
  expect(markdown.status()).toBe(200);
  expect(markdown.headers()['content-type']).toContain('text/markdown');
  expect(await markdown.text()).toContain('# AEO, GEO and AI Search for Ecommerce');
  const feed = await request.get('/blog/feed.xml');
  expect(feed.status()).toBe(200);
  expect(await feed.text()).toContain('<rss');
  expect(await feed.text()).toContain('answer-engine-optimization-ecommerce');
});

test('GTM uses denied consent by default while Clarity remains opt-in', async ({ page }) => {
  const requests: string[] = [];
  await page.route(/https:\/\/www\.googletagmanager\.com\/gtm\.js/, async (route) => {
    requests.push(route.request().url());
    await route.fulfill({ contentType: 'application/javascript', body: '' });
  });
  await page.route('https://www.clarity.ms/tag/zoefolndiv', async (route) => {
    requests.push(route.request().url());
    await route.fulfill({ contentType: 'application/javascript', body: '' });
  });

  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Cookie preferences' })).toBeVisible();
  expect(requests.filter((url) => url.includes('googletagmanager.com/gtm.js'))).toHaveLength(1);
  expect(requests.filter((url) => url.includes('clarity.ms/tag/'))).toEqual([]);
  const readConsentCalls = () =>
    page.evaluate(() => {
      const entries = (window as Window & { dataLayer?: unknown[] }).dataLayer ?? [];
      return entries.flatMap((entry) => {
        if (typeof entry !== 'object' || entry === null || !('length' in entry)) return [];
        const args = entry as { length?: number; [index: number]: unknown };
        if (typeof args.length !== 'number') return [];
        return [[args[0], args[1], args[2]]];
      });
    });
  let consentCalls = await readConsentCalls();
  expect(consentCalls).toContainEqual([
    'consent',
    'default',
    expect.objectContaining({
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    }),
  ]);
  await page.getByRole('button', { name: 'Deny analytics' }).click();
  await expect(page.getByRole('region', { name: 'Cookie preferences' })).toHaveCount(0);
  expect(requests.filter((url) => url.includes('clarity.ms/tag/'))).toEqual([]);

  await page.getByRole('button', { name: 'Cookie settings' }).click();
  await page.getByRole('button', { name: 'Allow analytics' }).click();
  await expect.poll(() => requests.filter((url) => url.includes('clarity.ms/tag/')).length).toBe(1);
  consentCalls = await readConsentCalls();
  expect(consentCalls).toContainEqual([
    'consent',
    'update',
    expect.objectContaining({ analytics_storage: 'granted' }),
  ]);
  expect(requests).toContain('https://www.clarity.ms/tag/zoefolndiv');

  await page.reload();
  await expect
    .poll(() => requests.filter((url) => url.includes('googletagmanager.com/gtm.js')).length)
    .toBe(2);
  consentCalls = await readConsentCalls();
  expect(consentCalls).toContainEqual([
    'consent',
    'default',
    expect.objectContaining({
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    }),
  ]);

  await page.getByRole('button', { name: 'Cookie settings' }).click();
  await page.getByRole('button', { name: 'Deny analytics' }).click();
  expect(await page.evaluate(() => localStorage.getItem('cp-cookie-consent'))).toBe('essential');
  consentCalls = await readConsentCalls();
  expect(consentCalls).toContainEqual([
    'consent',
    'update',
    expect.objectContaining({ analytics_storage: 'denied' }),
  ]);
});

test('sitemap, crawler rules and answer summary expose only current marketing routes', async ({
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/blog');
  expect(sitemap).toContain('/blog/ecommerce-seo-checklist-india');
  expect(sitemap).toContain('/blog/ecommerce-sxo-checklist-store-experience');
  expect(sitemap).toContain('/shopify-alternative-india');
  expect(sitemap).toContain('/features/gst-invoicing');
  expect(sitemap).not.toContain('/features/domains');
  // Only editorial articles carry <lastmod> (their fixed release date); other pages have none.
  for (const entry of sitemap.match(/<url>[\s\S]*?<\/url>/g) ?? []) {
    const lastmod = /<lastmod>(.*?)<\/lastmod>/.exec(entry)?.[1];
    if (!lastmod) continue;
    expect(entry).toMatch(/<loc>[^<]*\/blog\/[^<]+<\/loc>/);
  }
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  expect(new Set(urls).size).toBe(urls.length);
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('OAI-SearchBot');
  expect(robots).toContain('GPTBot');
  expect(robots).toContain('ClaudeBot');
  expect(robots).toContain('Disallow: /checkout');
  expect(robots).toContain('Sitemap:');
  expect(robots).toContain('http://localhost:3220/sitemap.xml');
  const llms = await (await request.get('/llms.txt')).text();
  expect(llms).toContain('# Make E Shop');
  expect(llms).toContain('/shopify-alternative-india');
  expect(llms).toContain('/blog/answer-engine-optimization-ecommerce/index.md');
  expect(llms).toContain('/robots.txt');
  expect(llms).toContain('/sitemap.xml');
  expect(llms).toContain('/blog/feed.xml');
  expect(llms).not.toContain('/features/domains');

  const platformResponse = await request.get('/');
  const platformCsp = platformResponse.headers()['content-security-policy'] ?? '';
  expect(platformCsp).toContain('https://www.clarity.ms');
  expect(platformCsp).toContain('https://www.googletagmanager.com');
  const tenantResponse = await request.get('http://127.0.0.1:3220/robots.txt', {
    headers: { host: 'demo.localhost:3220' },
  });
  const tenantCsp = tenantResponse.headers()['content-security-policy'] ?? '';
  // Stores may add their own Analytics or Clarity (Online store > Preferences), so those script
  // origins are allowed; only the marketing site widens the default-src fallback.
  const defaultSrc = (csp: string) =>
    csp.split(';').find((d) => d.trim().startsWith('default-src'));
  expect(defaultSrc(platformCsp)).toContain('clarity.ms');
  expect(defaultSrc(tenantCsp)?.trim()).toBe("default-src 'self'");
});

test('all marketing 404 boundaries provide useful paths and stay out of the index', async ({
  page,
}) => {
  const missingPaths = [
    '/no-such-page',
    '/features/domains',
    '/features/not-a-feature',
    '/guides/not-a-guide',
    '/glossary/not-a-term',
    '/legal/not-a-policy',
    '/templates/not-a-template',
  ];
  for (const path of missingPaths) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(
      page.getByRole('heading', { name: 'This page took a wrong turn.', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Explore templates' })).toHaveAttribute(
      'href',
      '/templates',
    );
    await expect(page.getByRole('link', { name: 'Setup guides' })).toHaveAttribute(
      'href',
      '/guides',
    );
    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('content')).join(','));
    expect(robots).toContain('noindex');
    const schema = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(schema.join('')).not.toContain('BreadcrumbList');
  }
});

test('store-route 404s choose a recovery page for the request host', async ({ request }) => {
  const platformResponse = await request.get('/cart', {
    headers: { host: 'localhost:3220' },
  });
  expect(platformResponse.status()).toBe(404);
  const platformHtml = await platformResponse.text();
  expect(platformHtml).toContain('This page took a wrong turn.');
  expect(platformHtml).toMatch(/<meta name="robots" content="[^"]*noindex/i);

  for (const path of ['/cart', '/features/not-a-feature', '/templates/not-a-template']) {
    const response = await request.get(path, {
      headers: { host: 'missing.localhost:3220' },
    });
    expect(response.status(), path).toBe(404);
    const html = await response.text();
    expect(html).toContain('We couldn’t find this store.');
    expect(html).toContain('Visit Make E Shop');
    expect(html).toContain('Contact support');
    expect(html).toMatch(/<meta name="robots" content="[^"]*noindex/i);
  }
});

test('comparison is readable on mobile and navigation reaches it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.screenshot({ path: 'test-results/marketing-home-mobile.png' });
  await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.getByRole('dialog').getByText('Why us', { exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('link', { name: 'Shopify alternatives in India' })
    .click();
  await expect(page).toHaveURL(/\/shopify-alternative-india$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  const table = page.getByRole('region', { name: 'Platform comparison table' });
  await expect(table).toHaveAttribute('tabindex', '0');
  await page.screenshot({ path: 'test-results/marketing-comparison-mobile.png', fullPage: true });
});

test('essential product and comparison content works without JavaScript', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('online store');
  await expect(page.getByRole('link', { name: 'Compare with Shopify in India' })).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: 'test-results/marketing-home-desktop.png' });
  await page.goto('/shopify-alternative-india');
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.locator('#faq summary').first()).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: 'test-results/marketing-comparison-desktop.png', fullPage: true });
  await context.close();
});

test('marketing pages have no WCAG 2.2 AA violations', async ({ browser }) => {
  // Reduced motion: scroll-reveal content is shown at once (and must be, for those visitors).
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
  const found: string[] = [];
  for (const path of [
    '/',
    '/pricing',
    '/features/gst-invoicing',
    '/templates',
    '/blog',
    '/blog/answer-engine-optimization-ecommerce',
    '/contact',
    '/no-such-page',
  ]) {
    await page.goto(path);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      // Pictures made of text (template thumbnails): decorative, exempt from WCAG 1.4.3.
      .exclude('[data-decorative]')
      .analyze();
    for (const v of result.violations) {
      const n = v.nodes[0];
      const data = n?.any[0]?.data as
        { fgColor?: string; bgColor?: string; contrastRatio?: number } | undefined;
      const colors = data?.fgColor
        ? ` ${data.fgColor} on ${data.bgColor} = ${data.contrastRatio}`
        : '';
      found.push(`${path} ${v.impact} ${v.id} ×${v.nodes.length}${colors}: ${n?.target.join(' ')}`);
    }
  }
  expect(found).toEqual([]);
});

test('the glossary answers terms in one line, with matching schema, Markdown and discovery links', async ({
  page,
  request,
}) => {
  const hub = await page.goto('/glossary');
  expect(hub?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveCount(1);
  const termLinks = await page
    .locator('dl dt a')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')));
  expect(termLinks.length).toBeGreaterThan(30);
  const hubLd = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
    nodes.flatMap((node) => {
      const data = JSON.parse(node.textContent ?? '{}');
      return Array.isArray(data) ? data : (data['@graph'] ?? [data]);
    }),
  );
  const set = hubLd.find((item) => item['@type'] === 'DefinedTermSet');
  expect(set.hasDefinedTerm).toHaveLength(termLinks.length);

  const response = await page.goto('/glossary/rto');
  expect(response?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('What is RTO?');
  await expect(page).toHaveTitle('RTO Meaning in Ecommerce: Definition and Example');
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(new URL(canonical!).pathname).toBe('/glossary/rto');
  const ld = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
    nodes.flatMap((node) => {
      const data = JSON.parse(node.textContent ?? '{}');
      return Array.isArray(data) ? data : (data['@graph'] ?? [data]);
    }),
  );
  const term = ld.find((item) => item['@type'] === 'DefinedTerm');
  expect(term.name).toBe('RTO (Return to Origin)');
  const definition = await page.locator('article p').first().innerText();
  expect(definition).toContain(term.description);
  expect(ld.some((item) => item['@type'] === 'BreadcrumbList')).toBe(true);
  expect(ld.find((item) => item['@type'] === 'FAQPage').mainEntity[0].name).toBe('What is RTO?');
  // Every link on the term page resolves.
  for (const href of await page
    .locator('article a[href^="/"]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')!))) {
    expect((await request.get(href)).status(), href).toBe(200);
  }

  const markdownHref = await page
    .locator('link[rel="alternate"][type="text/markdown"]')
    .getAttribute('href');
  const markdown = await request.get(new URL(markdownHref!).pathname);
  expect(markdown.headers()['content-type']).toContain('text/markdown');
  const md = await markdown.text();
  expect(md).toContain('# What is RTO?');
  expect(md).toContain(term.description);

  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/glossary/rto</loc>');
  const llms = await (await request.get('/llms.txt')).text();
  expect(llms).toContain('/glossary/rto/index.md');
  expect(llms).toContain('/llms-full.txt');
  const full = await request.get('/llms-full.txt');
  expect(full.status()).toBe(200);
  const fullText = await full.text();
  expect(fullText).toContain('What is RTO?');
  expect(fullText).toContain('Set Up Online Payments');
  expect((await request.get('/glossary/not-a-term/index.md')).status()).toBe(404);
});
