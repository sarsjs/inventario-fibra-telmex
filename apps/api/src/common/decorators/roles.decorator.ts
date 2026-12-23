import { SetMetadata } from '@nestjs/common';
import type { Role } from '../../generated/prisma/client';
import { ROLES_KEY } from '../metadata';

export const Roles = (...roles: Role[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
