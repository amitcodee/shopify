// Prints the token of the newest emailed link with a given path for one recipient, read from the
// outbox of the TEST database (E2E only: the API under test keeps sent email in memory, but the
// outbox row keeps the message). Used for links whose tokens are random, such as customer account
// activation, which email-link-token.js cannot derive.
// Usage: node scripts/outbox-link-token.js <email> <path prefix, e.g. /account/activate/>
import { existsSync } from 'node:fs';
import { createPrismaClient } from '../dist/index.js';

if (existsSync('.env')) process.loadEnvFile('.env');
const url = process.env.TEST_DATABASE_URL_PLATFORM;
const [email, prefix] = process.argv.slice(2);
if (!url || !email || !prefix?.startsWith('/')) {
  console.error(
    'Usage: node scripts/outbox-link-token.js <email> </path/prefix/> (needs TEST_DATABASE_URL_PLATFORM)',
  );
  process.exit(1);
}

const db = createPrismaClient(url);
try {
  const messages = await db.outboxMessage.findMany({
    where: { type: 'email', payload: { path: ['to'], equals: email } },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`${escaped}([\\w-]+)`);
  for (const message of messages) {
    const text = String(message.payload?.text ?? '');
    const match = pattern.exec(text);
    if (match) {
      process.stdout.write(match[1]);
      process.exit(0);
    }
  }
  console.error(`No email to ${email} with a ${prefix} link.`);
  process.exit(1);
} finally {
  await db.$disconnect();
}
