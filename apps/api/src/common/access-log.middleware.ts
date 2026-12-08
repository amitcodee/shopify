import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/** Requests slower than this are logged as warnings. */
export const SLOW_REQUEST_MS = 1000;

export interface AccessLogEntry {
  requestId: string;
  method: string;
  /** The matched route pattern (`/api/v1/storefront/orders/:token`), never the raw path. */
  route: string;
  status: number;
  durationMs: number;
}

/**
 * Builds the log entry. Paths can carry secrets (order-status and invitation tokens) and query
 * strings can carry anything, so only the route pattern is logged; unmatched requests (404s)
 * are logged as `(unmatched)` (audit OBS-01).
 */
export function accessLogEntry(req: Request, res: Response, durationMs: number): AccessLogEntry {
  const pattern = (req.route as { path?: unknown } | undefined)?.path;
  return {
    requestId: (req as Request & { id?: string }).id ?? '-',
    method: req.method,
    route: typeof pattern === 'string' ? `${req.baseUrl}${pattern}` : '(unmatched)',
    status: res.statusCode,
    durationMs: Math.round(durationMs * 10) / 10,
  };
}

/** One JSON line per finished request: id, method, route, status, latency. */
export function accessLog(logger = new Logger('HTTP')) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const started = process.hrtime.bigint();
    res.on('finish', () => {
      const entry = accessLogEntry(req, res, Number(process.hrtime.bigint() - started) / 1e6);
      // Load balancer and uptime probes would drown everything else.
      if (entry.route.includes('/health') && entry.status < 400) return;
      const line = JSON.stringify(entry);
      if (entry.status >= 500 || entry.durationMs >= SLOW_REQUEST_MS) logger.warn(line);
      else logger.log(line);
    });
    next();
  };
}
