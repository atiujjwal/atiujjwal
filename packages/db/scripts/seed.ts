// bun db:seed. Role permissions only for now (D-064); P0-11 adds the rest.
import { disconnect } from '../src/client';
import { seedRolePermissions } from '../src/seed-roles';

if (!process.env.DATABASE_URL) {
  console.error('Missing environment variable: DATABASE_URL (see .env.example)');
  process.exit(1);
}
const added = await seedRolePermissions();
console.log(`Role permissions added: ${added}`);
await disconnect();
