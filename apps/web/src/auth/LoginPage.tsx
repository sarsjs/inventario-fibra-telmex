import { useState } from 'react';
import { Navigate } from 'react-router';
import { useAuth } from './AuthContext';

export function LoginPage() {
  const {
    signInWithGoogle,
    signInWithEmail,
    linkWithInvitation,
    needsInvitation,
    error,
    configured,
    user,
  } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [invitation, setInvitation] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  if (user) return <Navigate to="/" replace />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-600 text-xl font-black text-white">
            FT
          </div>
          <h1 className="mt-4 text-xl font-bold text-white">Inventario de Fibra Telmex</h1>
          <p className="mt-1 text-sm text-slate-400">Control de almacén, entregas y consumo</p>
        </div>

        {!configured && (
          <p className="mb-4 rounded-lg border border-amber-700 bg-amber-950/50 p-3 text-xs text-amber-300">
            La autenticación no está configurada. Define las variables VITE_FIREBASE_* para
            habilitar el inicio de sesión.
          </p>
        )}

        {needsInvitation ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void run(() => linkWithInvitation(invitation));
            }}
          >
            <label className="block text-sm text-slate-300">
              Token de invitación
              <input
                value={invitation}
                onChange={(e) => setInvitation(e.target.value)}
                placeholder="Introduce el token enviado por tu administrador"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                required
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-sky-600 py-2.5 font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {busy ? 'Vinculando…' : 'Vincular cuenta'}
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              onClick={() => void run(signInWithGoogle)}
              disabled={busy || !configured}
              className="mb-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-white py-2.5 font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
            >
              Continuar con Google
            </button>

            <div className="my-4 flex items-center gap-2 text-xs text-slate-500">
              <span className="h-px flex-1 bg-slate-700" />
              o con correo
              <span className="h-px flex-1 bg-slate-700" />
            </div>

            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => signInWithEmail(email, password));
              }}
            >
              <label className="block text-sm text-slate-300">
                Correo
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  required
                />
              </label>
              <label className="block text-sm text-slate-300">
                Contraseña
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  required
                />
              </label>
              <button
                type="submit"
                disabled={busy || !configured}
                className="w-full rounded-lg bg-sky-600 py-2.5 font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
              >
                {busy ? 'Entrando…' : 'Iniciar sesión'}
              </button>
            </form>
          </>
        )}

        {error && <p className="mt-4 text-center text-sm text-red-400">{error}</p>}
      </div>
    </div>
  );
}
