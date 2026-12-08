import { existsSync } from 'node:fs';
import { ConsoleLogger, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadEnv } from './config/env.js';
import { initErrorReporting } from './common/error-reporting.js';
import { configureApp } from './configure-app.js';

async function bootstrap(): Promise<void> {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const env = loadEnv();
  initErrorReporting(env, 'api');

  // rawBody is needed to verify payment-provider webhook signatures.
  const app = await NestFactory.create(AppModule.register(env), {
    rawBody: true,
    // Structured JSON logs in production (one object per line, ready for log shipping).
    logger: new ConsoleLogger({ json: env.NODE_ENV === 'production' }),
  });
  configureApp(app, env);
  await app.listen(env.API_PORT);

  const url = `http://localhost:${env.API_PORT}`;
  Logger.log(`API listening on ${url}/api/v1 (docs: ${url}/api/docs)`, 'Bootstrap');
  if (env.NODE_ENV === 'production' && !env.SENTRY_DSN) {
    // Audit OBS-02: without it, 5xx errors and failed jobs reach only the container log.
    Logger.warn('SENTRY_DSN is not set: errors are not reported anywhere.', 'Bootstrap');
  }
}

void bootstrap();
