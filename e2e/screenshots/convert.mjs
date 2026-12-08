// Converts the captured guide screenshots (perf-results/guide-shots/*.png) to WebP in the
// storefront's public folder. Run from the repo root after the screenshots config:
//   node e2e/screenshots/convert.mjs
import { mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

// sharp is an API dependency (image re-encoding); borrow it from there.
const require = createRequire(join(process.cwd(), 'apps', 'api', 'package.json'));
const sharp = require('sharp');
const from = join(process.cwd(), 'perf-results', 'guide-shots');
const to = join(process.cwd(), 'apps', 'storefront', 'public', 'media', 'guides');
mkdirSync(to, { recursive: true });
for (const file of readdirSync(from).filter((f) => f.endsWith('.png'))) {
  const out = join(to, file.replace(/\.png$/, '.webp'));
  const info = await sharp(join(from, file)).webp({ quality: 82 }).toFile(out);
  console.log(file, '→', `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
}
