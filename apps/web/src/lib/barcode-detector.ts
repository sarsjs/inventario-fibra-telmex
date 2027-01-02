/**
 * Adaptador para escaneo de codigos QR y codigos de barras usando la API nativa
 * BarcodeDetector del navegador (Chrome en Android, Edge).
 *
 * En navegadores que no la soporten (iOS Safari, Firefox, etc.), se devuelve
 * supported = false y el llamador debe ofrecer entrada manual como alternativa.
 */
interface BarcodeDetectorResult {
  rawValue: string;
  format: string;
}

interface BarcodeDetector {
  detect(
    image:
      | ImageBitmap
      | ImageData
      | OffscreenCanvas
      | HTMLVideoElement
      | HTMLImageElement
      | HTMLCanvasElement
      | Blob
      | ImageData,
  ): Promise<BarcodeDetectorResult[]>;
}

interface BarcodeDetectorStatic {
  new (options?: { formats?: string[] }): BarcodeDetector;
  getSupportedFormats?(): Promise<string[]>;
}

declare const BarcodeDetector: BarcodeDetectorStatic;

export interface BarcodeScanResult {
  /** Valor leído del codigo (texto del QR, numero de barcode, etc.). */
  value: string;
  /** Formato del codigo detectado (qr_code, code_128, ean_13, etc.). */
  format: string;
}

export interface BarcodeDetectorAdapter {
  /** Si la API BarcodeDetector esta disponible en este navegador. */
  supported: boolean;
  /**
   * Inicializa el adaptador y devuelve los formatos soportados.
   * Debe llamarse antes de usar supportedFormats.
   */
  init: () => Promise<string[]>;
  /** Formatos de codigo soportados por el navegador (despues de init()). */
  supportedFormats: string[];
  /**
   * Escanea un archivo de imagen y devuelve los codigos detectados.
   * Lanza error si no hay soporte o no se detecta ningun codigo.
   */
  scan: (file: File) => Promise<BarcodeScanResult[]>;
}

async function getSupportedFormats(): Promise<string[]> {
  if (typeof BarcodeDetector === 'undefined') return [];
  try {
    return ((await BarcodeDetector.getSupportedFormats?.()) as string[]) ?? [];
  } catch {
    return [];
  }
}

function makeAdapter(): BarcodeDetectorAdapter {
  const supported = typeof BarcodeDetector !== 'undefined';
  let formatsPromise: Promise<string[]> | null = null;

  return {
    supported,
    supportedFormats: [],
    async init(): Promise<string[]> {
      if (!formatsPromise) {
        formatsPromise = getSupportedFormats();
      }
      const formats = await formatsPromise;
      this.supportedFormats = formats;
      return formats;
    },
    async scan(file: File): Promise<BarcodeScanResult[]> {
      if (!supported) {
        throw new Error('BarcodeDetector no esta disponible en este navegador.');
      }
      const imageBitmap = await createImageBitmap(file);
      const detector = new BarcodeDetector();
      const results = await detector.detect(imageBitmap);
      return results.map((result: BarcodeDetectorResult) => ({
        value: result.rawValue,
        format: result.format,
      }));
    },
  };
}

export const barcodeDetector = makeAdapter();
