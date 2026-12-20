// bun db:migrate: applies migrations, then sets the app_user password (DB-005, D-041).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const { DATABASE_URL, DIRECT_URL, APP_DB_PASSWORD } = process.env;
const missing = Object.entries({ DATABASE_URL, DIRECT_URL, APP_DB_PASSWORD })
  .filter(([, value]) => !value)
  .map(([name]) => name);
if (missing.length > 0) {
  console.error(`Missing environment variables: ${missing.join(', ')} (see .env.example)`);
  process.exit(1);
}

const deploy = spawnSync('bun', ['run', 'prisma', 'migrate', 'deploy'], {
  cwd: fileURLToPath(new URL('..', import.meta.url)),
  stdio: 'inherit',
});
if (deploy.status !== 0) process.exit(deploy.status ?? 1);

const owner = new PrismaClient({ datasourceUrl: DIRECT_URL });
try {
  // ALTER ROLE takes no bind parameters, so the value is quoted as an SQL literal.
  const literal = APP_DB_PASSWORD!.replaceAll("'", "''");
  await owner.$executeRawUnsafe(`ALTER ROLE app_user PASSWORD '${literal}'`);
} finally {
  await owner.$disconnect();
}
console.log('Migrations applied and app_user password set.');
