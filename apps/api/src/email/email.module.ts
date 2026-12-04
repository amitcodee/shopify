import { join } from 'node:path';
import { Global, Module } from '@nestjs/common';
import { ENV, type Env } from '../config/env.js';
import {
  DevMailboxSender,
  EMAIL_SENDER,
  type EmailSender,
  MemoryEmailSender,
  PostmarkEmailSender,
  SmtpEmailSender,
} from './email.js';

export function createEmailSender(env: Env): EmailSender {
  if (env.NODE_ENV === 'test') return new MemoryEmailSender();
  if (env.EMAIL_TRANSPORT === 'postmark') {
    // Presence is enforced by the env schema.
    return new PostmarkEmailSender(env.POSTMARK_SERVER_TOKEN ?? '', env.EMAIL_FROM);
  }
  if (env.EMAIL_TRANSPORT === 'smtp') {
    // Presence is enforced by the env schema.
    return new SmtpEmailSender(
      {
        host: env.SMTP_HOST ?? '',
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        user: env.SMTP_USER ?? '',
        password: env.SMTP_PASSWORD ?? '',
      },
      env.EMAIL_FROM,
      env.EMAIL_REPLY_TO,
    );
  }
  return new DevMailboxSender(join(env.STORAGE_DIR, 'mailbox'), env.EMAIL_FROM);
}

@Global()
@Module({
  providers: [{ provide: EMAIL_SENDER, inject: [ENV], useFactory: createEmailSender }],
  exports: [EMAIL_SENDER],
})
export class EmailModule {}
