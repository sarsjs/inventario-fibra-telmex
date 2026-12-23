import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';

export const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

@Injectable()
export class InvitationsService {
  /** Generates a cryptographically random one-time invitation token (plaintext). */
  generateToken(): string {
    return randomBytes(32).toString('hex');
  }

  /** Hashes a token for storage — the plaintext is never persisted. */
  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  expiresAt(): Date {
    return new Date(Date.now() + INVITATION_TTL_MS);
  }
}
