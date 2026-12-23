import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { RolesGuard } from './roles.guard';

function makeReflector(meta: { isPublic: boolean; roles: string[] | undefined }) {
  return {
    getAllAndOverride: vi.fn((key: string) => (key === 'isPublic' ? meta.isPublic : meta.roles)),
  } as unknown as Reflector;
}

function makeContext(user?: { role: string }) {
  const request = { user };
  const ctx = {
    getClass: () => ({}),
    getHandler: () => ({}),
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return ctx;
}

describe('RolesGuard', () => {
  it('allows a user whose role is in the required list (admin accede a sus funciones)', () => {
    const guard = new RolesGuard(makeReflector({ isPublic: false, roles: ['administrator'] }));
    expect(guard.canActivate(makeContext({ role: 'administrator' }))).toBe(true);
  });

  it('denies a user without the required role (instalador / encargado a rutas admin)', () => {
    const guard = new RolesGuard(makeReflector({ isPublic: false, roles: ['administrator'] }));
    expect(() => guard.canActivate(makeContext({ role: 'installer' }))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(makeContext({ role: 'warehouse_manager' }))).toThrow(
      ForbiddenException,
    );
  });

  it('denies when there is no authenticated user', () => {
    const guard = new RolesGuard(makeReflector({ isPublic: false, roles: ['administrator'] }));
    expect(() => guard.canActivate(makeContext(undefined))).toThrow(ForbiddenException);
  });

  it('allows routes that require no specific role (e.g. /auth/me)', () => {
    const guard = new RolesGuard(makeReflector({ isPublic: false, roles: undefined }));
    expect(guard.canActivate(makeContext({ role: 'installer' }))).toBe(true);
  });

  it('skips public routes', () => {
    const guard = new RolesGuard(makeReflector({ isPublic: true, roles: ['administrator'] }));
    expect(guard.canActivate(makeContext(undefined))).toBe(true);
  });
});
