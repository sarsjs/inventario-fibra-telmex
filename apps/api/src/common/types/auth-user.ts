import type { Role } from '../../generated/prisma/client';

export interface AuthUser {
  id: string;
  firebaseUid: string;
  email: string;
  role: Role;
}
