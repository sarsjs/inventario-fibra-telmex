/**
 * Componente de captura de evidencia fotográfica para PWA móvil.
 * Integra CameraCapture con validación y envío al backend mediante el endpoint de evidencia.
 * No simula el guardado: confirma la respuesta del servidor antes de considerar la evidencia persistida.
 */
import { useState, useCallback } from 'react';
import { CameraCapture, type CameraCaptureResult } from './CameraCapture';
import { apiRequest } from '../../lib/api';

export type EvidenceCaptureProps = {
  /** Tipo de evidencia: 'assignment' | 'consumption' | 'return'. */
  kind: 'assignment' | 'consumption' | 'return';
  /** ID del objeto relacionado (asignación, consumo, devolución). */
  id: string;
  /** Token de autenticación. */
  token: string;
  /** Etiqueta del botón de captura. */
  label?: string;
  /** Si está deshabilitado. */
  disabled?: boolean;
  /** Callback opcional cuando la evidencia se sube con éxito. */
  onUploaded?: (evidencePath?: string | null) => void;
  /** Clase CSS adicional. */
  className?: string;
};

const MAX_SIZE_MB = 10;

export function EvidenceCapture({
  kind,
  id,
  token,
  label = 'Adjuntar foto de evidencia',
  disabled = false,
  onUploaded,
  className = '',
}: EvidenceCaptureProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<boolean>(false);

  const handleCapture = useCallback(
    async (result: CameraCaptureResult) => {
      setUploadError(null);
      setIsUploading(true);
      try {
        const evidenceBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result;
            if (typeof result === 'string') {
              resolve(result.split(',')[1] ?? '');
            } else {
              reject(new Error('No se pudo leer la imagen.'));
            }
          };
          reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
          reader.readAsDataURL(result.file);
        });

        await apiRequest(`/v1/assignments/evidence/${kind}/${id}`, token, {
          method: 'POST',
          body: JSON.stringify({
            evidenceBase64,
            evidenceMimeType: result.mimeType,
          }),
        });

        setUploaded(true);
        if (onUploaded) onUploaded(undefined);
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : 'No se pudo subir la evidencia al servidor.',
        );
      } finally {
        setIsUploading(false);
      }
    },
    [kind, id, token, onUploaded],
  );

  const reset = useCallback(() => {
    setUploadError(null);
    setUploaded(false);
    setIsUploading(false);
  }, []);

  return (
    <div className={className}>
      {uploaded && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-900/30 border border-emerald-800/50 px-3 py-2 text-xs text-emerald-300 mb-3">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          Evidencia guardada en el servidor.
        </div>
      )}

      <CameraCapture
        label={label}
        disabled={disabled || isUploading}
        maxSizeMB={MAX_SIZE_MB}
        onCapture={handleCapture}
        className="mb-3"
      />

      {isUploading && <p className="text-xs text-slate-400">Subiendo evidencia al servidor…</p>}

      {uploadError && (
        <p role="alert" className="mt-1 text-xs text-rose-400">
          {uploadError}
        </p>
      )}

      {!uploaded && !isUploading && !uploadError && (
        <button
          type="button"
          onClick={reset}
          disabled={disabled}
          className="mt-2 text-xs text-slate-500 underline hover:text-slate-300"
        >
          Cambiar foto
        </button>
      )}
    </div>
  );
}
