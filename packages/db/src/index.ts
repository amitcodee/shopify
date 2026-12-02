import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';

export * from './generated/prisma/client.js';
export { setTenant, withTenant, type TenantTx } from './tenant.js';
export { isUuid } from './uuid.js';

/**
 * Creates a Prisma client over node-postgres. Every session runs in UTC: Prisma reads and writes `timestamp` columns as UTC, so raw SQL using
 * `now()` must agree with it regardless of the database server's own TimeZone setting.
 */
export interface DatabaseLimits {
  /** Pool size for this client. */
  poolMax?: number;
  /** Cancel any statement running longer than this (ms). */
  statementTimeoutMs?: number;
  /** Give up waiting for a row or table lock after this (ms). */
  lockTimeoutMs?: number;
  /** End a session that sits idle inside an open transaction for this long (ms). */
  idleInTransactionTimeoutMs?: number;
}

export function createPrismaClient(
  connectionString: string,
  limits: DatabaseLimits = {},
): PrismaClient {
  const settings = ['-c TimeZone=UTC'];
  if (limits.statementTimeoutMs) settings.push(`-c statement_timeout=${limits.statementTimeoutMs}`);
  if (limits.lockTimeoutMs) settings.push(`-c lock_timeout=${limits.lockTimeoutMs}`);
  if (limits.idleInTransactionTimeoutMs) {
    settings.push(`-c idle_in_transaction_session_timeout=${limits.idleInTransactionTimeoutMs}`);
  }
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      options: settings.join(' '),
      ...(limits.poolMax ? { max: limits.poolMax } : {}),
      // Fail fast instead of queueing forever when the pool is exhausted or the server is down.
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 30_000,
    }),
  });
}
