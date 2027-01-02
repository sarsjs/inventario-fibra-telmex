import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';

export type EvidenceMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

@Injectable()
export class EvidenceStorageService {
  constructor(private readonly config: ConfigService) {}

  private settings() {
    const configuredUrl = this.config.get<string>('SUPABASE_URL');
    const key = this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY');
    const bucket = this.config.get<string>('SUPABASE_BUCKET');
    const projectRef = this.config.get<string>('SUPABASE_PROJECT_REF');
    if (!configuredUrl || !key || !bucket)
      throw new ServiceUnavailableException('Evidence storage is not configured');
    if (projectRef && !/^[a-z0-9]{20}$/.test(projectRef))
      throw new ServiceUnavailableException('Evidence storage project reference is invalid');

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(configuredUrl);
    } catch {
      throw new ServiceUnavailableException('Evidence storage URL is invalid');
    }

    // Only accept a plain HTTPS Supabase project origin. This prevents a
    // misconfigured environment variable from turning storage calls into SSRF.
    if (
      parsedUrl.protocol !== 'https:' ||
      !parsedUrl.hostname.endsWith('.supabase.co') ||
      parsedUrl.hostname === 'supabase.co' ||
      (projectRef !== undefined && parsedUrl.hostname !== `${projectRef}.supabase.co`) ||
      parsedUrl.username ||
      parsedUrl.password ||
      parsedUrl.port ||
      parsedUrl.pathname !== '/' ||
      parsedUrl.search ||
      parsedUrl.hash
    ) {
      throw new ServiceUnavailableException('Evidence storage URL is invalid');
    }

    return { url: parsedUrl.origin, key, bucket };
  }

  decodeImage(
    base64: string,
    mimeType: string,
  ): { bytes: Buffer; mimeType: EvidenceMimeType; ext: string } {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType))
      throw new BadRequestException('Evidence must be a JPEG, PNG or WebP image');
    const normalized = base64.replace(/^data:image\/(?:jpeg|png|webp);base64,/, '');
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) || normalized.length === 0)
      throw new BadRequestException('Evidence image data is invalid');
    const bytes = Buffer.from(normalized, 'base64');
    if (bytes.length === 0 || bytes.length > 10 * 1024 * 1024)
      throw new BadRequestException('Evidence image must be no larger than 10 MB');
    const signatures: Record<EvidenceMimeType, boolean> = {
      'image/jpeg':
        bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
      'image/png':
        bytes.length >= 8 &&
        bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
      'image/webp':
        bytes.length >= 12 &&
        bytes.toString('ascii', 0, 4) === 'RIFF' &&
        bytes.toString('ascii', 8, 12) === 'WEBP',
    };
    if (!signatures[mimeType as EvidenceMimeType])
      throw new BadRequestException('Evidence content does not match its image type');
    const ext = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/png' ? 'png' : 'webp';
    return { bytes, mimeType: mimeType as EvidenceMimeType, ext };
  }

  private objectPath(path: string): string {
    const segments = path.split('/');
    if (segments.some((segment) => !segment || segment === '.' || segment === '..'))
      throw new BadRequestException('Evidence path is invalid');
    return segments.map(encodeURIComponent).join('/');
  }

  async upload(path: string, bytes: Buffer, mimeType: EvidenceMimeType): Promise<void> {
    const { url, key, bucket } = this.settings();
    const safePath = this.objectPath(path);
    const response = await fetch(
      `${url}/storage/v1/object/${encodeURIComponent(bucket)}/${safePath}`,
      {
        method: 'POST',
        headers: {
          apikey: key,
          'Content-Type': mimeType,
          'x-upsert': 'false',
        },
        body: new Uint8Array(bytes),
      },
    );
    if (!response.ok) throw new ServiceUnavailableException('Evidence upload failed');
  }

  async remove(path: string): Promise<void> {
    const { url, key, bucket } = this.settings();
    await fetch(`${url}/storage/v1/object/${encodeURIComponent(bucket)}`, {
      method: 'DELETE',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefixes: [path] }),
    });
  }

  async signedUrl(path: string): Promise<string> {
    const { url, key, bucket } = this.settings();
    const safePath = this.objectPath(path);
    const response = await fetch(
      `${url}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${safePath}`,
      {
        method: 'POST',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ expiresIn: 300 }),
      },
    );
    if (!response.ok) throw new ServiceUnavailableException('Evidence link could not be created');
    const result = (await response.json()) as { signedURL?: string };
    if (!result.signedURL) throw new ServiceUnavailableException('Evidence link was not returned');
    return result.signedURL.startsWith('http')
      ? result.signedURL
      : `${url}/storage/v1${result.signedURL}`;
  }

  path(scope: string, id: string, ext: string): string {
    return `${scope}/${id}/${randomUUID()}.${ext}`;
  }
}
