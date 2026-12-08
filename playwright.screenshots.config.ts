import base from './playwright.config';

/** Guide screenshots for the marketing site, run on demand: `playwright test -c playwright.screenshots.config.ts`. */
export default { ...base, testMatch: 'screenshots/*.spec.ts', testIgnore: [], retries: 0 };
