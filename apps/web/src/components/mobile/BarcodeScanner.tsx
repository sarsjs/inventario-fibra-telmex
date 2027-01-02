/**
 * Componente de escaneo de codigos QR y barras usando BarcodeDetector API nativa.
 * Si el navegador no lo soporta (iOS Safari, Firefox), muestra alternativa de entrada manual.
 */
import { useState, useCallback, useEffect } from 'react';
import { barcodeDetector } from '../../lib/barcode-detector';

export type BarcodeScannerProps = {
  /** Callback con el valor escaneado. */
  onScan?: (value: string, format: string) => void;
  /** Si el escáner está deshabilitado. */
  disabled?: boolean;
  /** Texto del botón de escaneo. */
  label?: string;
  /** Clase CSS adicional. */
  className?: string;
};

export function BarcodeScanner({
  onScan,
  disabled = false,
  label = 'Escanear código QR o de barras',
  className = '',
}: BarcodeScannerProps) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [formats, setFormats] = useState<string[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string>('');

  useEffect(() => {
    barcodeDetector
      .init()
      .then((f) => {
        setSupported(true);
        setFormats(f);
      })
      .catch(() => {
        setSupported(false);
      });
  }, []);

  const scanFile = useCallback(
    async (file: File) => {
      setError(null);
      try {
        const results = await barcodeDetector.scan(file);
        if (results.length === 0) {
          setError('No se detectó ningún código en la imagen.');
          return;
        }
        // Usar el primer resultado válido que no sea duplicado consecutivo
        const result = results.find((r) => r.value !== lastScanned) ?? results[0];
        if (!result) {
          setError('No se detectó ningún código válido en la imagen.');
          return;
        }
        setLastScanned(result.value);
        if (onScan) onScan(result.value, result.format);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al escanear el código.');
      } finally {
        setIsScanning(false);
      }
    },
    [onScan, lastScanned],
  );

  const handleFileInput = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const f = event.target.files?.[0];
      if (!f) return;
      setIsScanning(true);
      void scanFile(f);
    },
    [scanFile],
  );

  return (
    <div className={className}>
      {supported === null && (
        <p className="text-xs text-slate-500">Verificando soporte de escaneo…</p>
      )}

      {supported === false && (
        <div className="rounded-xl border border-slate-700 bg-slate-800 p-4">
          <p className="text-sm text-slate-300 mb-3">
            El escaneo con cámara no está disponible en este navegador.
          </p>
          <label className="block cursor-pointer">
            <button
              type="button"
              disabled={disabled}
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
                <path d="M1 1l22 22" />
                <path d="M22 1l-22 22" />
              </svg>
              {label} (entrada manual)
            </button>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileInput}
              className="hidden"
              disabled={disabled}
            />
          </label>
          <p className="mt-2 text-xs text-slate-500">
            Captura una foto del código QR o de barras y el sistema intentará leerlo.
          </p>
        </div>
      )}

      {supported === true && (
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <label className="block cursor-pointer sm:shrink-0">
            <button
              type="button"
              disabled={disabled || isScanning}
              onClick={() => {
                setError(null);
                setIsScanning(true);
              }}
              className={`w-full sm:w-auto min-h-12 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700`}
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
              onClick={() => {
                setError(null);
                setIsScanning(true);
              }}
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
