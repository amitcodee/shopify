import { defineConfig } from 'vitest/config';

// Only the TypeScript sources: `dist/` is never cleaned, so compiled copies of renamed or deleted
// tests would otherwise run (and fail) alongside the current ones.
export default defineConfig({
  test: { include: ['src/**/*.test.ts'] },
});
