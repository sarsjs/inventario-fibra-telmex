import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import {
  apiActivateUser,
  apiCreateUser,
  apiDeactivateUser,
  apiListUsers,
  apiReissueInvitation,
} from '../../lib/api';
import { roleLabel } from '../../layout/NavItems';
import type { Role, UserProfile } from '../../lib/types';

const STATUS_LABEL: Record<UserProfile['status'], string> = {
  invited: 'Invitado',
  active: 'Activo',
  disabled: 'Desactivado',
};

export function UsersPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('installer');
  const [lastInvitation, setLastInvitation] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const users = useQuery({
    queryKey: ['users'],
    queryFn: () => apiListUsers(token!),
    enabled: Boolean(token),
  });

  const create = useMutation({
    mutationFn: (body: { email: string; name: string; role: Role }) => apiCreateUser(token!, body),
    onSuccess: () => {
      setLastInvitation(null);
      setError(null);
      setNotice('Usuario agregado. Podrá entrar con Google usando este mismo correo.');
      setEmail('');
      setShowForm(false);
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (e) => setError((e as Error).message),
  });

  const reissue = useMutation({
    mutationFn: (user: UserProfile) => apiReissueInvitation(token!, user.id),
    onSuccess: (data) => {
      setError(null);
      setLastInvitation(data.invitationToken);
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (e) => setError((e as Error).message),
  });

  const toggleStatus = useMutation({
    mutationFn: (u: UserProfile) =>
      u.status === 'disabled' ? apiActivateUser(token!, u.id) : apiDeactivateUser(token!, u.id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['users'] }),
    onError: (e) => setError((e as Error).message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Usuarios y roles</h1>
          <p className="mt-1 text-sm text-slate-400">
            Administra quién puede entrar y qué funciones puede usar.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((value) => !value)}
          className="shrink-0 rounded-xl bg-sky-500 px-3 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
        >
          {showForm ? 'Cancelar' : '+ Nuevo usuario'}
        </button>
      </div>

      {lastInvitation && (
        <div className="rounded-xl border border-emerald-700 bg-emerald-950/50 p-4">
          <p className="text-sm font-semibold text-emerald-300">
            Código de respaldo creado (se muestra una sola vez):
          </p>
          <code className="mt-1 block break-all rounded bg-slate-900 p-2 text-xs text-white">
            {lastInvitation}
          </code>
          <button
            type="button"
            onClick={() => setLastInvitation(null)}
            className="mt-2 text-xs text-slate-400 hover:text-white"
          >
            Ocultar
          </button>
        </div>
      )}

      {showForm && (
        <form
          className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 md:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            setNotice(null);
            create.mutate({ email, name: email.split('@')[0] ?? email, role });
          }}
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Correo de Google"
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            required
          />
          <details className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-300">
            <summary className="cursor-pointer">
              Rol:{' '}
              {role === 'installer'
                ? 'Instalador'
                : role === 'warehouse_manager'
                  ? 'Almacén'
                  : 'Administrador'}
            </summary>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="mt-2 w-full rounded border border-slate-600 bg-slate-900 px-2 py-1 text-sm text-white"
            >
              <option value="installer">Instalador</option>
              <option value="warehouse_manager">Almacén</option>
              <option value="administrator">Administrador</option>
            </select>
          </details>
          <button
            type="submit"
            disabled={create.isPending}
            className="rounded-lg bg-sky-600 py-2 font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {create.isPending ? 'Agregando…' : 'Agregar usuario'}
          </button>
        </form>
      )}

      {notice && <p className="text-sm text-emerald-400">{notice}</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="space-y-3 md:hidden">
        {(users.data ?? []).map((u) => (
          <article key={u.id} className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-semibold text-white">{u.name}</h2>
                <p className="mt-1 break-all text-sm text-slate-400">{u.email}</p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${u.status === 'active' ? 'bg-emerald-950 text-emerald-300' : u.status === 'invited' ? 'bg-amber-950 text-amber-300' : 'bg-slate-800 text-slate-400'}`}
              >
                {STATUS_LABEL[u.status]}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-sky-950/70 px-2.5 py-1 text-sky-300">
                {roleLabel(u.role)}
              </span>
              <span className="rounded-full bg-slate-800 px-2.5 py-1 text-slate-400">
                Último acceso:{' '}
                {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString('es-MX') : '—'}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {u.status === 'invited' && !u.firebaseUid && (
                <button
                  type="button"
                  disabled={reissue.isPending}
                  onClick={() => {
                    if (window.confirm('Esto invalidará el código anterior. ¿Generar otro?')) {
                      setError(null);
                      setNotice(null);
                      reissue.mutate(u);
                    }
                  }}
                  className="rounded-lg bg-amber-600/80 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {reissue.isPending ? 'Generando…' : 'Nuevo código'}
                </button>
              )}
              <button
                type="button"
                onClick={() => toggleStatus.mutate(u)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold text-white ${u.status === 'disabled' ? 'bg-emerald-700' : 'bg-slate-700'}`}
              >
                {u.status === 'disabled' ? 'Activar usuario' : 'Desactivar usuario'}
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-xl border border-slate-800 md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900 text-slate-400">
            <tr>
              <th className="px-4 py-2">Nombre</th>
              <th className="px-4 py-2">Correo</th>
              <th className="px-4 py-2">Rol</th>
              <th className="px-4 py-2">Estado</th>
              <th className="px-4 py-2">Último acceso</th>
              <th className="px-4 py-2">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 bg-slate-900/50 text-slate-200">
            {(users.data ?? []).map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-2">{u.name}</td>
                <td className="px-4 py-2">{u.email}</td>
                <td className="px-4 py-2">{roleLabel(u.role)}</td>
                <td className="px-4 py-2">{STATUS_LABEL[u.status]}</td>
                <td className="px-4 py-2">
                  {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('es-MX') : '—'}
                </td>
                <td className="px-4 py-2">
                  {u.status !== 'disabled' ? (
                    <>
                      {u.status === 'invited' && !u.firebaseUid && (
                        <button
                          type="button"
                          disabled={reissue.isPending}
                          onClick={() => {
                            if (
                              window.confirm('Esto invalidará el código anterior. ¿Generar otro?')
                            ) {
                              setError(null);
                              setNotice(null);
                              reissue.mutate(u);
                            }
                          }}
                          className="mr-2 rounded-md bg-amber-600/80 px-2 py-1 text-xs text-white hover:bg-amber-600 disabled:opacity-50"
                        >
                          {reissue.isPending ? 'Generando…' : 'Nuevo código'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleStatus.mutate(u)}
                        className="rounded-md bg-red-600/80 px-2 py-1 text-xs text-white hover:bg-red-600"
                      >
                        Desactivar
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleStatus.mutate(u)}
                      className="rounded-md bg-emerald-600/80 px-2 py-1 text-xs text-white hover:bg-emerald-600"
                    >
                      Activar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
