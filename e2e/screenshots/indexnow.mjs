// Tells IndexNow (Bing, Yandex and others) about every URL in the live sitemap after a deploy.
// The key is public by design: it is the file apps/storefront/public/<key>.txt.
//   node e2e/screenshots/indexnow.mjs https://makeeshop.in
import { readdirSync } from 'node:fs';

const site = (process.argv[2] ?? 'https://makeeshop.in').replace(/\/$/, '');
const keyFile = readdirSync('apps/storefront/public').find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('No IndexNow key file in apps/storefront/public');
const key = keyFile.replace(/\.txt$/, '');
const xml = await (await fetch(`${site}/sitemap.xml`)).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: new URL(site).host,
    key,
    keyLocation: `${site}/${keyFile}`,
    urlList: urls.slice(0, 10000),
  }),
});
console.log(`IndexNow: ${urls.length} URLs → HTTP ${res.status}`);
