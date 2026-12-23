import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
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

  it('rejects image data that does not match its declared type', () => {
    expect(() => storage.decodeImage(onePixelPng, 'image/jpeg')).toThrow(BadRequestException);
  });
});
