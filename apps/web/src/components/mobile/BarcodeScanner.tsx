/**
 * Componente de escaneo de codigos QR y barras usando BarcodeDetector API nativa.
 *
 * Procesa imagenes estaticas seleccionadas desde el selector de archivos o la
 * galeria del dispositivo. NO implementa lectura continua en tiempo real desde
 * la camara: el adaptador BarcodeDetector analiza un archivo de imagen ya
 * capturado. En navegadores sin soporte (iOS Safari, Firefox) se ofrece
 * entrada manual de texto mediante un input.
 */
import { useState, useCallback, useEffect, useRef } from 'react';
import { barcodeDetector } from '../../lib/barcode-detector';

export type BarcodeScannerProps = {
  /** Callback con el valor escaneado y su formato. */
  onScan?: (value: string, format: string) => void;
  /** Si el escaner esta deshabilitado. */
  disabled?: boolean;
  /** Texto del boton de escaneo. */
  label?: string;
  /** Clase CSS adicional. */
  className?: string;
};

export function BarcodeScanner({
  onScan,
  disabled = false,
  label = 'Escanear codigo QR o de barras',
  className = '',
}: BarcodeScannerProps) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [formats, setFormats] = useState<string[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string>('');

  const scanFileInputRef = useRef<HTMLInputElement>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // El soporte de BarcodeDetector se conoce sincronicamente desde el adaptador
    // (typeof BarcodeDetector !== 'undefined'). No es necesario esperar a init()
    // para saber si el navegador lo soporta. init() solo se usa para obtener
    // los formatos soportados.
    setSupported(barcodeDetector.supported);
    barcodeDetector
      .init()
      .then((f) => setFormats(f))
      .catch(() => setFormats([]));
  }, []);

  const scanFile = useCallback(
    async (file: File) => {
      setError(null);
      setIsScanning(true);
      try {
        const results = await barcodeDetector.scan(file);
        if (results.length === 0) {
          setError('No se detecto ningun codigo en la imagen.');
          return;
        }
        const result = results.find((r) => r.value !== lastScanned) ?? results[0];
        if (!result) {
          setError('No se detecto ningun codigo valido en la imagen.');
          return;
        }
        setLastScanned(result.value);
        if (onScan) onScan(result.value, result.format);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al escanear el codigo.');
      } finally {
        setIsScanning(false);
      }
    },
    [onScan, lastScanned],
  );

  const handleFileInput = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (disabled) return;
      const f = event.target.files?.[0];
      if (!f) return;
      void scanFile(f);
    },
    [disabled, scanFile],
  );

  /** Abre el selector de archivo asociado al boton principal de escaneo. */
  const openScanFile = useCallback(() => {
    setError(null);
    scanFileInputRef.current?.click();
  }, []);

  /** Abre el selector de archivo asociado al boton de galeria. */
  const openGalleryFile = useCallback(() => {
    setError(null);
    galleryFileInputRef.current?.click();
  }, []);

  return (
    <div className={className}>
      {supported === null && (
        <p className="text-xs text-slate-500">Verificando soporte de escaneo…</p>
      )}

      {supported === false && (
        <div className="rounded-xl border border-slate-700 bg-slate-800 p-4">
          <p className="text-sm text-slate-300 mb-3">
            El escaneo de codigos no esta disponible en este navegador.
          </p>
          <p className="text-sm text-slate-400 mb-3">
            El navegador no soporta la API BarcodeDetector, por lo que no se puede analizar imagenes
            de codigos QR o de barras.
          </p>
          <label className="block cursor-pointer">
            <input
              type="text"
              placeholder="Escribe el codigo QR o de barras manualmente"
              disabled={disabled}
              className="w-full min-h-12 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
              onChange={(e) => {
                const value = e.target.value.trim();
                if (value && onScan) onScan(value, 'manual');
              }}
            />
          </label>
          <p className="mt-2 text-xs text-slate-500">
            Ingresa el codigo alfanumerico impreso junto al codigo QR o de barras.
          </p>
        </div>
      )}

      {supported === true && (
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <label className="block cursor-pointer sm:shrink-0">
            <button
              type="button"
              disabled={disabled || isScanning}
              onClick={openScanFile}
              className="w-full sm:w-auto min-h-12 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-5 w-5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M1 1l22 22" />
                <path d="M22 1l-22 22" />
              </svg>
              {label}
            </button>
            <input
              ref={scanFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileInput}
              className="hidden"
              disabled={disabled || isScanning}
            />
          </label>

          <label className="flex-1 cursor-pointer">
            <button
              type="button"
              disabled={disabled || isScanning}
              onClick={openGalleryFile}
              className="w-full min-h-12 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-5 w-5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="1" y="1" width="18" height="18" rx="2" ry="2" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              Seleccionar imagen
            </button>
            <input
              ref={galleryFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileInput}
              className="hidden"
              disabled={disabled || isScanning}
            />
          </label>

          {formats.length > 0 && (
            <span className="text-xs text-slate-500 shrink-0 whitespace-nowrap">
              Soporta: {formats.join(', ')}
            </span>
          )}
        </div>
      )}

      {isScanning && <p className="mt-2 text-xs text-sky-300">Escaneando imagen…</p>}

      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}
