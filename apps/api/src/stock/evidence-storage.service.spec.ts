import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import { EvidenceStorageService } from './evidence-storage.service';

const storage = new EvidenceStorageService({} as ConfigService);
const onePixelPng = 'iVBORw0KGgo=';

describe('EvidenceStorageService', () => {
  it('accepts PNG data whose bytes match the declared type', () => {
    const result = storage.decodeImage(onePixelPng, 'image/png');
    expect(result.mimeType).toBe('image/png');
    expect(result.ext).toBe('png');
  });

  it('rejects a MIME type that is not allowed', () => {
    expect(() => storage.decodeImage(onePixelPng, 'application/pdf')).toThrow(BadRequestException);
  });

  it('rejects evidence storage URLs outside the configured Supabase HTTPS domain', async () => {
    const unsafeStorage = new EvidenceStorageService({
      get: (name: string) =>
        ({
          SUPABASE_URL: 'http://127.0.0.1:54321',
          SUPABASE_SERVICE_ROLE_KEY: 'test-key',
          SUPABASE_BUCKET: 'evidence',
        })[name],
    } as unknown as ConfigService);

    await expect(
      unsafeStorage.upload('scope/id/file.png', Buffer.from('x'), 'image/png'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('encodes evidence path segments before requesting Supabase', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    const configuredStorage = new EvidenceStorageService({
      get: (name: string) =>
        ({
          SUPABASE_URL: 'https://bccaoytzhkrbvswoeunn.supabase.co',
          SUPABASE_SERVICE_ROLE_KEY: 'test-key',
          SUPABASE_BUCKET: 'evidence',
        })[name],
    } as unknown as ConfigService);

    try {
      await configuredStorage.upload('scope/id?query=1/file.png', Buffer.from('x'), 'image/png');
      expect(fetchMock).toHaveBeenCalledWith(
        'https://bccaoytzhkrbvswoeunn.supabase.co/storage/v1/object/evidence/scope/id%3Fquery%3D1/file.png',
        expect.any(Object),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rejects image data that does not match its declared type', () => {
    expect(() => storage.decodeImage(onePixelPng, 'image/jpeg')).toThrow(BadRequestException);
  });
});
