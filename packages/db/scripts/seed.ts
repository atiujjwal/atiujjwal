// bun db:seed (P0-11, 01 section 11). Adds what is missing; running it twice changes nothing.
import { hash } from '@node-rs/argon2';
import { disconnect } from '../src/client';
import { runSeed } from '../src/seed';

const { DATABASE_URL, SEED_OWNER_EMAIL, SEED_OWNER_PASSWORD, SEED_DEMO_DATA } = process.env;
const missing = Object.entries({ DATABASE_URL, SEED_OWNER_EMAIL, SEED_OWNER_PASSWORD })
  .filter(([, value]) => !value)
  .map(([name]) => name);
if (missing.length > 0) {
  console.error(`Missing environment variables: ${missing.join(', ')} (see .env.example)`);
  process.exit(1);
}

try {
  // The library default is Argon2id, as in apps/platform (SEC-001).
  const result = await runSeed({
    ownerEmail: SEED_OWNER_EMAIL!,
    ownerPasswordHash: await hash(SEED_OWNER_PASSWORD!),
    demo: SEED_DEMO_DATA === 'true',
  });
  console.log('Seed done:', JSON.stringify(result));
} finally {
  await disconnect();
}
