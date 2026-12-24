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
      <h1 className="text-2xl font-bold text-white">Usuarios</h1>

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

      {notice && <p className="text-sm text-emerald-400">{notice}</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="overflow-x-auto rounded-xl border border-slate-800">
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
