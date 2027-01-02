import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import { EvidenceStorageService } from './evidence-storage.service';

const storage = new EvidenceStorageService({} as ConfigService);
const onePixelPng = 'iVBORw0KGgo=';

function createStorage(
  url = 'https://yrdgdbquegujulbddrcs.supabase.co',
  projectRef: string | undefined = 'yrdgdbquegujulbddrcs',
) {
  return new EvidenceStorageService({
    get: (name: string) =>
      ({
        SUPABASE_URL: url,
        SUPABASE_PROJECT_REF: projectRef,
        SUPABASE_SERVICE_ROLE_KEY: 'test-key',
        SUPABASE_BUCKET: 'inventario-evidencias',
      })[name],
  } as unknown as ConfigService);
}

describe('EvidenceStorageService', () => {
  it('accepts PNG data whose bytes match the declared type', () => {
    const result = storage.decodeImage(onePixelPng, 'image/png');
    expect(result.mimeType).toBe('image/png');
    expect(result.ext).toBe('png');
  });

  it('rejects a MIME type that is not allowed', () => {
    expect(() => storage.decodeImage(onePixelPng, 'application/pdf')).toThrow(BadRequestException);
  });

  it.each([
    'http://127.0.0.1:54321',
    'https://supabase.co',
    'https://attacker.supabase.co.evil.example',
    'https://user:password@yrdgdbquegujulbddrcs.supabase.co',
    'https://yrdgdbquegujulbddrcs.supabase.co:8443',
    'https://yrdgdbquegujulbddrcs.supabase.co/path',
  ])('rejects unsafe storage URL %s', async (url) => {
    const unsafeStorage = createStorage(url);
    await expect(
      unsafeStorage.upload('scope/id/file.png', Buffer.from('x'), 'image/png'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('rejects a valid Supabase URL that does not match the expected test project', async () => {
    const mismatchedStorage = createStorage('https://bccaoytzhkrbvswoeunn.supabase.co');
    await expect(
      mismatchedStorage.upload('scope/id/file.png', Buffer.from('x'), 'image/png'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('rejects an invalid configured Supabase project reference', async () => {
    const invalidReference = createStorage(
      'https://yrdgdbquegujulbddrcs.supabase.co',
      'not-a-valid-project-ref',
    );
    await expect(
      invalidReference.upload('scope/id/file.png', Buffer.from('x'), 'image/png'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('uploads to the Supabase project configured for this environment', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    try {
      await createStorage().upload('scope/id/file.png', Buffer.from('x'), 'image/png');
      expect(fetchMock).toHaveBeenCalledWith(
        'https://yrdgdbquegujulbddrcs.supabase.co/storage/v1/object/inventario-evidencias/scope/id/file.png',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ apikey: 'test-key' }),
        }),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('encodes evidence path segments before requesting Supabase', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    try {
      await createStorage().upload('scope/id?query=1/file.png', Buffer.from('x'), 'image/png');
      expect(fetchMock).toHaveBeenCalledWith(
        'https://yrdgdbquegujulbddrcs.supabase.co/storage/v1/object/inventario-evidencias/scope/id%3Fquery%3D1/file.png',
        expect.any(Object),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('creates signed URLs against the configured project origin', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ signedURL: '/object/sign/inventario-evidencias/file.png?token=test' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    try {
      const url = await createStorage().signedUrl('scope/id/file.png');
      expect(fetchMock).toHaveBeenCalledWith(
        'https://yrdgdbquegujulbddrcs.supabase.co/storage/v1/object/sign/inventario-evidencias/scope/id/file.png',
        expect.any(Object),
      );
      expect(url).toBe(
        'https://yrdgdbquegujulbddrcs.supabase.co/storage/v1/object/sign/inventario-evidencias/file.png?token=test',
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('removes objects against the configured project origin', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    try {
      await createStorage().remove('scope/id/file.png');
      expect(fetchMock).toHaveBeenCalledWith(
        'https://yrdgdbquegujulbddrcs.supabase.co/storage/v1/object/inventario-evidencias',
        expect.objectContaining({ method: 'DELETE' }),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rejects image data that does not match its declared type', () => {
    expect(() => storage.decodeImage(onePixelPng, 'image/jpeg')).toThrow(BadRequestException);
  });
});
