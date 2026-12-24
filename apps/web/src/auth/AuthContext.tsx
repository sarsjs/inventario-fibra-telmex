import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { apiLinkAccount, apiMe, apiTouchSession } from '../lib/api';
import {
  auth,
  currentIdToken,
  isFirebaseConfigured,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase';
import type { AuthUser } from '../lib/types';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  needsInvitation: boolean;
  loading: boolean;
  error: string | null;
  configured: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  linkWithInvitation: (invitationToken: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsInvitation, setNeedsInvitation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const resolveSession = useCallback(async () => {
    const idToken = await currentIdToken();
    if (!idToken) {
      setUser(null);
      setToken(null);
      setNeedsInvitation(false);
      return;
    }
    try {
      const me = await apiMe(idToken);
      setUser(me);
      setToken(idToken);
      setNeedsInvitation(false);
      // Explicit session signal (lastLoginAt) — fired once per sign-in, not per request.
      void apiTouchSession(idToken);
    } catch (e) {
      const message = (e as Error).message;
      if (
        !message.includes('registered') &&
        !message.includes('invitation') &&
        !message.includes('pending')
      ) {
        setError(message);
        setUser(null);
        setToken(null);
        return;
      }

      try {
        // A verified Google account matching an active pending invite can link
        // automatically; the installer no longer needs to enter a shared code.
        await apiLinkAccount(idToken);
        const linkedUser = await apiMe(idToken);
        setUser(linkedUser);
        setToken(idToken);
        setNeedsInvitation(false);
        setError(null);
        void apiTouchSession(idToken);
      } catch (linkError) {
        setNeedsInvitation(true);
        setUser(null);
        setToken(idToken);
        const linkMessage = (linkError as Error).message;
        setError(
          linkMessage.toLowerCase().includes('invitation')
            ? 'No hay una invitación activa para este correo. Confirma que elegiste el correo registrado por el administrador.'
            : linkMessage,
        );
      }
    }
  }, []);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, () => {
      void resolveSession().finally(() => setLoading(false));
    });
    return unsub;
  }, [resolveSession]);

  const signInWithGoogleFn = useCallback(async () => {
    setError(null);
    try {
      await signInWithGoogle();
      await resolveSession();
    } catch (e) {
      setError((e as Error).message);
    }
  }, [resolveSession]);

  const signInWithEmailFn = useCallback(
    async (email: string, password: string) => {
      setError(null);
      try {
        await signInWithEmail(email, password);
        await resolveSession();
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [resolveSession],
  );

  const linkWithInvitationFn = useCallback(
    async (invitationToken: string) => {
      setError(null);
      const idToken = await currentIdToken();
      if (!idToken) throw new Error('No hay sesión de Firebase activa');
      await apiLinkAccount(idToken, invitationToken);
      await resolveSession();
    },
    [resolveSession],
  );

  const signOutFn = useCallback(async () => {
    if (auth) await auth.signOut();
    setUser(null);
    setToken(null);
    setNeedsInvitation(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      needsInvitation,
      loading,
      error,
      configured: isFirebaseConfigured,
      signInWithGoogle: signInWithGoogleFn,
      signInWithEmail: signInWithEmailFn,
      linkWithInvitation: linkWithInvitationFn,
      signOut: signOutFn,
      refresh: resolveSession,
    }),
    [
      user,
      token,
      needsInvitation,
      loading,
      error,
      signInWithGoogleFn,
      signInWithEmailFn,
      linkWithInvitationFn,
      signOutFn,
      resolveSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
