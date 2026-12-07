import { defineConfig } from '../apps/api/node_modules/vitest/dist/config.js';
import swc from '../apps/api/node_modules/unplugin-swc/dist/index.js';

// Deliberately does not load .env, start the app, migrate a database, or call a provider.
export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' }, jsc: { parser: { syntax: 'typescript', decorators: true }, transform: { legacyDecorator: true, decoratorMetadata: true } } })],
  test: {
    environment: 'node',
    include: ['audit-evidence/source-validation.test.ts', 'apps/api/src/**/*.test.ts'],
    fileParallelism: false,
  },
});
