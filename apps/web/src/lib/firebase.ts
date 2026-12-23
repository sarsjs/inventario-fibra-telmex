import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { initializeApp } from 'firebase/app';

// Public Firebase config (VITE_-prefixed). The browser only ever sees public
// configuration — never a service account or admin credentials.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;

export const googleProvider = new GoogleAuthProvider();

/** Signs in with Google and returns the Firebase ID token. */
export async function signInWithGoogle(): Promise<string> {
  if (!auth) throw new Error('Firebase no está configurado');
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user.getIdToken();
}

/** Signs in with email/password and returns the Firebase ID token. */
export async function signInWithEmail(email: string, password: string): Promise<string> {
  if (!auth) throw new Error('Firebase no está configurado');
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user.getIdToken();
}

/** Returns the current user's fresh ID token (or null when signed out). */
export async function currentIdToken(): Promise<string | null> {
  if (!auth?.currentUser) return null;
  return auth.currentUser.getIdToken();
}
