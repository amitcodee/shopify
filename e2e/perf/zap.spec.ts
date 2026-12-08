import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from '@playwright/test';

/**
 * OWASP ZAP quick scan (spider + active scan) of the LOCAL test servers only (audit phases 4/5).
 * Never point it at staging or production without written approval. Needs ZAP_JAR (path to
 * zap-x.y.z.jar) and JAVA_HOME. Run: `playwright test -c playwright.perf.config.ts -g ZAP`.
 */
const OUT = join(process.cwd(), 'perf-results');
const TARGETS = [
  ['admin', 'http://localhost:3110/login'],
  ['landing', 'http://localhost:3210/'],
  ['api', 'http://localhost:4100/api/v1/health'],
] as const;

test('ZAP quick scan of the local servers', () => {
  const jar = process.env.ZAP_JAR;
  test.skip(!jar, 'ZAP_JAR not set');
  test.setTimeout(60 * 60_000);
  const java = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', 'java') : 'java';
  mkdirSync(OUT, { recursive: true });
  for (const [name, url] of TARGETS) {
    const report = join(OUT, `zap-${name}.json`);
    execFileSync(
      java,
      ['-Xmx1g', '-jar', jar!, '-cmd', '-quickurl', url, '-quickout', report, '-quickprogress'],
      { cwd: dirname(jar!), stdio: 'pipe', timeout: 20 * 60_000 },
    );
    const sites = JSON.parse(readFileSync(report, 'utf8')).site as {
      alerts: { riskdesc: string; name: string; count: string }[];
    }[];
    for (const a of sites.flatMap((s) => s.alerts)) {
      console.log(`ZAP ${name}: ${a.riskdesc} — ${a.name} (×${a.count})`);
    }
  }
});
