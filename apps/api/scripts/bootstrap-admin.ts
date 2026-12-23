/**
 * Single-use bootstrap for the FIRST administrator.
 *
 * There is no HTTP endpoint that grants `administrator`. This script is run
 * manually by an operator once, then BOOTSTRAP_ADMIN_TOKEN must be removed.
 *
 * Safety:
 *   - Requires BOOTSTRAP_ADMIN_TOKEN (credential) to be set.
 *   - Serializes concurrent runs via `pg_advisory_xact_lock` (transaction-scoped),
 *     then re-checks that no active administrator exists inside the same
 *     critical section — so two simultaneous runs cannot both create an admin.
 *   - Creating the PostgreSQL admin row is the atomic commit point.
 *
 * Required env: DATABASE_URL, FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL,
 *   FIREBASE_PRIVATE_KEY, BOOTSTRAP_ADMIN_TOKEN, BOOTSTRAP_ADMIN_EMAIL,
 *   BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_PASSWORD.
 *
 * Usage: BOOTSTRAP_ADMIN_TOKEN=... pnpm --filter @inventory/api bootstrap
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { createHash } from 'node:crypto';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { Prisma, PrismaClient, Role } from '../src/generated/prisma/client';
import { BOOTSTRAP_ADVISORY_LOCK_ID } from '../src/common/constants';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing required environment variable: ${name}`);
    process.exit(1);
  }
  return value;
}

async function main(): Promise<void> {
  const bootstrapToken = requireEnv('BOOTSTRAP_ADMIN_TOKEN');

  const url = requireEnv('DATABASE_URL');
  const firebaseProjectId = requireEnv('FIREBASE_PROJECT_ID');
  const firebaseClientEmail = requireEnv('FIREBASE_CLIENT_EMAIL');
  const firebasePrivateKey = requireEnv('FIREBASE_PRIVATE_KEY');
  const email = requireEnv('BOOTSTRAP_ADMIN_EMAIL').toLowerCase();
  const name = process.env.BOOTSTRAP_ADMIN_NAME ?? 'Administrator';
  const password = requireEnv('BOOTSTRAP_ADMIN_PASSWORD');

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

  // Compute a fingerprint of the token for the audit trail (never store the raw secret).
  const tokenFingerprint = createHash('sha256').update(bootstrapToken).digest('hex').slice(0, 12);

  // 1. Create (or reuse) the Firebase account for the administrator.
  const firebaseApp = initializeApp({
    projectId: firebaseProjectId,
    credential: cert({
      projectId: firebaseProjectId,
      clientEmail: firebaseClientEmail,
      privateKey: firebasePrivateKey.replace(/\\n/g, '\n'),
    }),
  });

  let uid: string;
  let createdFirebaseUser = false;
  try {
    const existing = await getAuth(firebaseApp).getUserByEmail(email);
    uid = existing.uid;
  } catch {
    const created = await getAuth(firebaseApp).createUser({
      email,
      password,
      displayName: name,
    });
    uid = created.uid;
    createdFirebaseUser = true;
  }

  // 2. Atomic, serialized commit point: lock → check → create the admin row.
  try {
    const user = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(${Number(BOOTSTRAP_ADVISORY_LOCK_ID)}::bigint)`,
      );

      const adminCount = await tx.user.count({
        where: { role: 'administrator', status: 'active' },
      });
      if (adminCount > 0) {
        throw new Error('Bootstrap already performed: an active administrator already exists.');
      }

      return tx.user.create({
        data: {
          firebaseUid: uid,
          email,
          name,
          role: Role.administrator,
          status: 'active',
        },
      });
    });

    await prisma.auditLog.create({
      data: {
        actorId: 'system',
        actorEmail: 'system:bootstrap',
        action: 'users.bootstrap',
        targetType: 'user',
        targetId: user.id,
        detail: { email, tokenFingerprint },
      },
    });

    console.log(`Bootstrap complete. Administrator "${user.email}" created.`);
    console.log('Remove BOOTSTRAP_ADMIN_TOKEN from the environment now.');
  } catch (error) {
    // Compensation: if we created a fresh Firebase account but the DB commit
    // failed (e.g. an admin already exists), remove the orphan Firebase user.
    if (createdFirebaseUser) {
      try {
        await getAuth(firebaseApp).deleteUser(uid);
        console.warn('Created Firebase user was removed as compensation for the failed bootstrap.');
      } catch (cleanupError) {
        console.warn(
          'Failed to clean up the created Firebase user:',
          (cleanupError as Error).message,
        );
      }
    }
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: Error) => {
  console.error('Bootstrap failed:', error.message);
  process.exit(1);
});
