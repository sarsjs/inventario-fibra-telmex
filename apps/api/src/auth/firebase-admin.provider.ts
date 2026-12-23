import { Provider } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import type { Auth } from 'firebase-admin/auth';
import { FIREBASE_ADMIN_AUTH } from './firebase-admin.constants';

/**
 * Builds (or skips) the Firebase Admin Auth instance from environment.
 * Returns `null` when credentials are missing so the app still boots in a
 * development environment; protected routes then reject with a clear message
 * and unit tests override this token with a mock.
 */
function buildFirebaseAuth(): Auth | null {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !privateKey) {
    console.warn('[firebase-admin] credentials missing — authentication is disabled.');
    return null;
  }

  try {
    const app = admin.initializeApp({
      projectId,
      credential: admin.cert({
        projectId,
        clientEmail,
        privateKey: privateKey.replace(/\\n/g, '\n'),
      }),
    });
    return getAuth(app);
  } catch (error) {
    console.warn('[firebase-admin] failed to initialize:', (error as Error).message);
    return null;
  }
}

export const firebaseAdminProvider: Provider = {
  provide: FIREBASE_ADMIN_AUTH,
  useFactory: (): Auth | null => buildFirebaseAuth(),
};
