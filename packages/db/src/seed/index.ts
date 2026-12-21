// P0-11: runs every seed step in order. Safe to run again: it only adds what is missing.
import { authContext, withTenant } from '../tenant';
import { seedRolePermissions } from '../seed-roles';
import { seedCatalog } from './catalog';
import { seedDemoClients, seedInternalClient } from './clients';
import { seedOwner } from './owner';
import { seedSettings } from './settings';

export interface SeedOptions {
  ownerEmail: string;
  /** Argon2id hash of the Owner password, made by the caller (SEC-001). */
  ownerPasswordHash: string;
  demo: boolean;
}

export interface SeedResult {
  rolePermissions: number;
  catalog: number;
  settings: number;
  owner: boolean;
  internalClient: boolean;
  demoClients: number;
}

export async function runSeed(options: SeedOptions): Promise<SeedResult> {
  const rolePermissions = await seedRolePermissions();
  const catalog = await seedCatalog();
  const settings = await seedSettings();
  const owner = await seedOwner(options.ownerEmail, options.ownerPasswordHash);
  const internalClient = await seedInternalClient();
  let demoClients = 0;
  if (options.demo) {
    const ownerRow = await withTenant(authContext(), (tx) =>
      tx.staffUser.findUniqueOrThrow({ where: { email: options.ownerEmail } }),
    );
    demoClients = await seedDemoClients(ownerRow.id);
  }
  return { rolePermissions, catalog, settings, owner, internalClient, demoClients };
}
