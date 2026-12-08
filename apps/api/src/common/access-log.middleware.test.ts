import { EventEmitter } from 'node:events';
import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { accessLog, accessLogEntry } from './access-log.middleware.js';

function fakeRequest(over: Partial<Request> & { id?: string } = {}) {
  return {
    method: 'GET',
    baseUrl: '/api/v1/storefront',
    originalUrl: '/api/v1/storefront/orders/secret-token?email=a@b.c',
    route: { path: '/orders/:token' },
    id: 'req-1',
    ...over,
  } as unknown as Request;
}

function fakeResponse(statusCode: number) {
  return Object.assign(new EventEmitter(), { statusCode }) as unknown as Response;
}

describe('access log (OBS-01)', () => {
  it('logs the route pattern, never the token or query string', () => {
    const entry = accessLogEntry(fakeRequest(), fakeResponse(200), 12.34);
    expect(entry).toEqual({
      requestId: 'req-1',
      method: 'GET',
      route: '/api/v1/storefront/orders/:token',
      status: 200,
      durationMs: 12.3,
    });
    expect(JSON.stringify(entry)).not.toMatch(/secret-token|email/);
  });

  it('labels unmatched requests instead of echoing their path', () => {
    const entry = accessLogEntry(fakeRequest({ route: undefined }), fakeResponse(404), 1);
    expect(entry.route).toBe('(unmatched)');
  });

  it('writes one line when the response finishes; warns on 5xx; skips healthy probes', () => {
    const logger = { log: vi.fn(), warn: vi.fn() };
    const mw = accessLog(logger as never);
    const run = (req: Request, status: number) => {
      const res = fakeResponse(status);
      mw(req, res, () => undefined);
      (res as unknown as EventEmitter).emit('finish');
    };
    run(fakeRequest(), 200);
    run(fakeRequest(), 503);
    run(fakeRequest({ baseUrl: '/api/v1/health', route: { path: '/ready' } } as never), 200);
    expect(logger.log).toHaveBeenCalledTimes(1);
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(JSON.parse(logger.warn.mock.calls[0]![0] as string)).toMatchObject({ status: 503 });
  });
});

describe('maskEmail (OBS-04)', async () => {
  const { maskEmail } = await import('../email/email.js');
  it('keeps only the first letter and the domain', () => {
    expect(maskEmail('priya@example.com')).toBe('p***@example.com');
    expect(maskEmail('not-an-address')).toBe('***');
  });
});
