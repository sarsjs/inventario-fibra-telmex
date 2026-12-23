import type { AuthUser, UserProfile } from './types';

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000';

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string[] } | null;
    throw new Error(body?.message?.[0] ?? `Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function apiMe(token: string): Promise<AuthUser> {
  return request<AuthUser>('/v1/auth/me', { headers: { Authorization: `Bearer ${token}` } });
}

export function apiLinkAccount(idToken: string, invitationToken: string): Promise<AuthUser> {
  return request<AuthUser>('/v1/auth/link', {
    method: 'POST',
    body: JSON.stringify({ idToken, invitationToken }),
  });
}

export function apiTouchSession(token: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>('/v1/auth/session', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function apiListUsers(token: string): Promise<UserProfile[]> {
  return request<UserProfile[]>('/v1/users', { headers: { Authorization: `Bearer ${token}` } });
}

export function apiCreateUser(
  token: string,
  body: { email: string; name: string; role: string },
): Promise<{ user: UserProfile; invitationToken: string }> {
  return request('/v1/users', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export function apiUpdateUser(
  token: string,
  id: string,
  body: { name?: string; role?: string; status?: string },
): Promise<UserProfile> {
  return request(`/v1/users/${id}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

export function apiDeactivateUser(token: string, id: string): Promise<UserProfile> {
  return request(`/v1/users/${id}/deactivate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function apiActivateUser(token: string, id: string): Promise<UserProfile> {
  return request(`/v1/users/${id}/activate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}
