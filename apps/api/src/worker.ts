/**
 * Standalone background worker (outbox delivery, unpaid-order expiry). Run it as its own
 * process in production with RUN_JOBS=false on the API instances; in development the API runs
 * these jobs in-process.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConsoleLogger, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { initErrorReporting } from './common/error-reporting.js';
import { loadEnv } from './config/env.js';

/** Touched every 30 seconds; read by the worker's container health check. */
const WORKER_HEARTBEAT_FILE = join(tmpdir(), 'worker-heartbeat');

/** How long a stopping worker waits for open connections to close before it exits anyway. */
const STOP_WITHIN_MS = 3_000;

async function bootstrap(): Promise<void> {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const env = loadEnv({ ...process.env, RUN_JOBS: 'true' });
  initErrorReporting(env, 'worker');
  const app = await NestFactory.createApplicationContext(AppModule.register(env), {
    logger: new ConsoleLogger({ json: env.NODE_ENV === 'production' }),
  });
  // Stop at once when the container is told to (a deploy): close what can be closed, but never
  // wait on a job that is still running. Jobs are safe to cut short and pick up again, and a
  // worker that ignored the signal kept the whole site down for 30 extra seconds per deploy.
  let stopping = false;
  const stop = (signal: string) => {
    if (stopping) return;
    stopping = true;
    Logger.log(`Worker stopping (${signal})`, 'Worker');
    const done = () => process.exit(0);
    setTimeout(done, STOP_WITHIN_MS).unref();
    void app.close().then(done, done);
  };
  process.once('SIGTERM', () => stop('SIGTERM'));
  process.once('SIGINT', () => stop('SIGINT'));
  Logger.log('Worker running', 'Worker');
  // Keep the process alive (jobs run on unref'd timers) and prove the event loop is not stuck:
  // the container health check fails once this file is older than two minutes.
  const heartbeat = () => writeFileSync(WORKER_HEARTBEAT_FILE, new Date().toISOString());
  heartbeat();
  setInterval(heartbeat, 30_000);
}

void bootstrap();
