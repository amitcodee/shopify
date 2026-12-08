import base from './playwright.config';

/** Audit phase 10 (Lighthouse + bounded k6), run on demand: `playwright test -c playwright.perf.config.ts`. */
export default { ...base, testMatch: 'perf/*.spec.ts', testIgnore: [], retries: 0 };
