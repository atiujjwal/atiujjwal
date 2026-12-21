// P0-11, Q-057 (7): the Owner staff user from SEED_OWNER_EMAIL / SEED_OWNER_PASSWORD (01 section 11).
import { withTenant, authContext } from '../tenant';
import { auditCreated } from './audit';

/** Creates the Owner if no staff user has that email. An existing account is never changed. */
export async function seedOwner(email: string, passwordHash: string): Promise<boolean> {
  return withTenant(authContext(), async (tx) => {
    if (await tx.staffUser.findUnique({ where: { email } })) return false;
    const owner = await tx.staffUser.create({
      data: { name: 'Ujjwal', email, passwordHash, role: 'OWNER', status: 'ACTIVE' },
    });
    await auditCreated(tx, 'StaffUser', 'staff_user.create', [owner.id]);
    return true;
  });
}
