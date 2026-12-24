import type { AuthUser, UserProfile } from './types';

const BASE_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '');

export async function apiRequest<T>(
  path: string,
  token?: string,
  init: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
    const message = Array.isArray(body?.message) ? body.message[0] : body?.message;
    throw new Error(message ?? `Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function apiMe(token: string): Promise<AuthUser> {
  return apiRequest<AuthUser>('/v1/auth/me', token, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function apiLinkAccount(idToken: string, invitationToken?: string): Promise<AuthUser> {
  return apiRequest<AuthUser>('/v1/auth/link', undefined, {
    method: 'POST',
    body: JSON.stringify({ idToken, ...(invitationToken ? { invitationToken } : {}) }),
  });
}

export function apiTouchSession(token: string): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>('/v1/auth/session', token, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function apiListUsers(token: string): Promise<UserProfile[]> {
  return apiRequest<UserProfile[]>('/v1/users', token, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function apiCreateUser(
  token: string,
  body: { email: string; name: string; role: string },
): Promise<{ user: UserProfile; invitationToken: string }> {
  return apiRequest('/v1/users', token, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export function apiReissueInvitation(
  token: string,
  id: string,
): Promise<{ user: UserProfile; invitationToken: string }> {
  return apiRequest(`/v1/users/${id}/invitation`, token, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function apiUpdateUser(
  token: string,
  id: string,
  body: { name?: string; role?: string; status?: string },
): Promise<UserProfile> {
  return apiRequest(`/v1/users/${id}`, token, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export function apiDeactivateUser(token: string, id: string): Promise<UserProfile> {
  return apiRequest(`/v1/users/${id}/deactivate`, token, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function apiActivateUser(token: string, id: string): Promise<UserProfile> {
  return apiRequest(`/v1/users/${id}/activate`, token, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}
