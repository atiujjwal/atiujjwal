// The only Prisma client of the Platform. Private on purpose: queries go through withTenant (DB-005).
import { PrismaClient } from '@prisma/client';

let client: PrismaClient | undefined;

export function prisma(): PrismaClient {
  // DATABASE_URL points at the restricted app_user role (DB-005).
  client ??= new PrismaClient();
  return client;
}

export async function disconnect(): Promise<void> {
  await client?.$disconnect();
  client = undefined;
}
