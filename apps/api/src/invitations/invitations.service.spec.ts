import { describe, expect, it } from 'vitest';
import { InvitationsService } from './invitations.service';

describe('InvitationsService', () => {
  const service = new InvitationsService();

  it('generates a 64-hex token', () => {
    expect(service.generateToken()).toMatch(/^[0-9a-f]{64}$/);
  });

  it('generates distinct tokens each time', () => {
    expect(service.generateToken()).not.toBe(service.generateToken());
  });

  it('hashes deterministically and does not expose the plaintext', () => {
    const token = service.generateToken();
    const hash = service.hashToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toBe(token);
    expect(service.hashToken(token)).toBe(hash);
  });
});
