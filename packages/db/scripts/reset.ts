// bun db:reset (P0-11): wipes the LOCAL database, applies migrations and seeds it. Never runs against a remote host.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const { DIRECT_URL, DATABASE_URL } = process.env;
if (!DIRECT_URL || !DATABASE_URL) {
  console.error('Missing environment variables: DIRECT_URL, DATABASE_URL (see .env.example)');
  process.exit(1);
}
const local = /@(localhost|127\.0\.0\.1|\[::1\]|host\.docker\.internal)[:/]/;
if (!local.test(DIRECT_URL) || process.env.NODE_ENV === 'production') {
  console.error('db:reset only runs against a local database.');
  process.exit(1);
}

const dbDir = fileURLToPath(new URL('..', import.meta.url));
const steps: [string, string[], string][] = [
  [
    'bun',
    ['run', 'prisma', 'migrate', 'reset', '--force', '--skip-seed', '--skip-generate'],
    dbDir,
  ],
  ['bun', ['scripts/migrate.ts'], dbDir],
  ['bun', ['scripts/seed.ts'], dbDir],
];
for (const [command, args, cwd] of steps) {
  const run = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (run.status !== 0) process.exit(run.status ?? 1);
}
console.log('Database reset and seeded.');
