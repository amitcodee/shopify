import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createTestApp, type TestContext } from './utils.js';

// OBS-01: the real app writes one access-log line per request, with the route pattern.
describe('Access log', () => {
  let ctx: TestContext;
  const lines: string[] = [];

  beforeAll(async () => {
    process.env.ACCESS_LOG = 'true';
    vi.spyOn(Logger.prototype, 'log').mockImplementation((m: unknown) => {
      lines.push(String(m));
    });
    vi.spyOn(Logger.prototype, 'warn').mockImplementation((m: unknown) => {
      lines.push(String(m));
    });
    ctx = await createTestApp();
  });

  afterAll(async () => {
    delete process.env.ACCESS_LOG;
    vi.restoreAllMocks();
    await ctx?.close();
  });

  it('logs method, route pattern, status and latency, not the ids in the path', async () => {
    const storeId = randomUUID();
    const res = await ctx
      .http()
      .get(`/api/v1/admin/stores/${storeId}/orders?email=someone@example.com`)
      .expect(401);
    const requestId = res.headers['x-request-id'] as string;
    await vi.waitFor(() => expect(lines.some((l) => l.includes(requestId))).toBe(true));
    const line = lines.find((l) => l.includes(requestId))!;
    expect(JSON.parse(line)).toMatchObject({
      requestId,
      method: 'GET',
      route: expect.stringMatching(/^\/api\/v1\/admin\/stores\/:storeId\/orders$/),
      status: 401,
      durationMs: expect.any(Number),
    });
    expect(line).not.toContain(storeId);
    expect(line).not.toContain('someone@example.com');
  });
});
