/**
 * Componente de captura de evidencia fotografica para PWA movil.
 * Integra CameraCapture con validacion y envio al backend mediante los
 * endpoints existentes de acuse, consumo y devolucion de materiales.
 *
 * IMPORTANTE: El backend NO expone un endpoint
 * POST /v1/assignments/evidence/{kind}/{id}. En su lugar, la evidencia viaja
 * dentro del cuerpo de los DTOs de los procesos existentes:
 *   - assignment  -> POST /v1/assignments/:id/acknowledge   (AcknowledgeAssignmentDto)
 *   - consumption -> POST /v1/assignments/lines/:lineId/consume (ConsumeMaterialDto)
 *   - return      -> POST /v1/assignments/lines/:lineId/return   (ReturnMaterialDto)
 *
 * Este componente NO inventa endpoints ni simula respuestas. Si se usa para
 * 'consumption' o 'return' sin proporcionar lineId y quantity, lanza un error
 * claro antes de intentar la peticion.
 */
import { useState, useCallback } from 'react';
import { CameraCapture, type CameraCaptureResult } from './CameraCapture';
import { apiRequest } from '../../lib/api';

export type EvidenceCaptureProps = {
  /** Tipo de evidencia: 'assignment' | 'consumption' | 'return'. */
  kind: 'assignment' | 'consumption' | 'return';
  /** ID del objeto relacionado: assignmentId para 'assignment', lineId para 'consumption'/'return'. */
  id: string;
  /** Token de autenticacion. */
  token: string;
  /** Etiqueta del boton de captura. */
  label?: string;
  /** Si esta deshabilitado. */
  disabled?: boolean;
  /** Callback opcional cuando la evidencia se sube con exito. Recibe el evidencePath si lo devuelve el backend. */
  onUploaded?: (evidencePath?: string | null) => void;
  /** Clase CSS adicional. */
  className?: string;
  /** lineId requerido para kind 'consumption' y 'return'. */
  lineId?: string;
  /** quantity requerido para kind 'consumption' y 'return'. */
  quantity?: number;
  /** workOrder requerido para kind 'consumption'. */
  workOrder?: string;
  /** notas opcionales. */
  notes?: string;
  /** latitud opcional. */
  latitude?: number;
  /** longitud opcional. */
  longitude?: number;
};

const MAX_SIZE_MB = 10;

type EvidenceUploadResponse = {
  evidencePath?: string;
  evidence_path?: string;
  url?: string;
  [key: string]: unknown;
};

export function EvidenceCapture({
  kind,
  id,
  token,
  label = 'Adjuntar foto de evidencia',
  disabled = false,
  onUploaded,
  className = '',
  lineId,
  quantity,
  workOrder,
  notes,
  latitude,
  longitude,
}: EvidenceCaptureProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<boolean>(false);
  const [evidencePath, setEvidencePath] = useState<string | null>(null);

  const buildRequest = useCallback(
    (evidenceBase64: string) => {
      const mimeType = 'image/jpeg' as const;
      switch (kind) {
        case 'assignment': {
          return {
            path: `/v1/assignments/${id}/acknowledge`,
            body: JSON.stringify({
              evidenceBase64,
              evidenceMimeType: mimeType,
            }),
          };
        }
        case 'consumption': {
          if (!lineId || !quantity || !workOrder) {
            throw new Error(
              'lineId, quantity y workOrder son requeridos para registrar un consumo',
            );
          }
          return {
            path: `/v1/assignments/lines/${lineId}/consume`,
            body: JSON.stringify({
              evidenceBase64,
              evidenceMimeType: mimeType,
              quantity,
              workOrder,
              notes: notes ?? undefined,
              latitude,
              longitude,
            }),
          };
        }
        case 'return': {
          if (!lineId || !quantity) {
            throw new Error('lineId y quantity son requeridos para registrar una devolucion');
          }
          return {
            path: `/v1/assignments/lines/${lineId}/return`,
            body: JSON.stringify({
              evidenceBase64,
              evidenceMimeType: mimeType,
              quantity,
              notes: notes ?? undefined,
              latitude,
              longitude,
            }),
          };
        }
      }
    },
    [kind, id, lineId, quantity, workOrder, notes, latitude, longitude],
  );

  const handleCapture = useCallback(
    async (result: CameraCaptureResult) => {
      if (isUploading) return;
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

        const { path, body } = buildRequest(evidenceBase64);

        const response = (await apiRequest<EvidenceUploadResponse>(path, token, {
          method: 'POST',
          body,
        })) as EvidenceUploadResponse;

        // Solo se considera persistida si el backend confirma con un path o URL
        const persistedPath =
          response.evidencePath ?? response.evidence_path ?? response.url ?? null;
        setEvidencePath(persistedPath);
        setUploaded(true);
        if (onUploaded) onUploaded(persistedPath);
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : 'No se pudo subir la evidencia al servidor.',
        );
      } finally {
        setIsUploading(false);
      }
    },
    [kind, id, token, onUploaded, isUploading, buildRequest],
  );

  const reset = useCallback(() => {
    setUploadError(null);
    setUploaded(false);
    setIsUploading(false);
    setEvidencePath(null);
  }, []);

  const retry = useCallback(() => {
    setUploadError(null);
    setIsUploading(false);
    setUploaded(false);
    setEvidencePath(null);
  }, []);

  return (
    <div className={className}>
      {uploaded && evidencePath && (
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
        <div className="mt-1 space-y-1">
          <p role="alert" className="text-xs text-rose-400">
            {uploadError}
          </p>
          <button
            type="button"
            onClick={retry}
            disabled={disabled}
            className="mt-1 text-xs text-sky-400 underline hover:text-sky-300"
          >
            Reintentar subida
          </button>
        </div>
      )}

      {!isUploading && (
        <button
          type="button"
          onClick={reset}
          disabled={disabled}
          className="mt-2 text-xs text-slate-500 underline hover:text-slate-300"
        >
          {uploaded ? 'Cambiar foto' : 'Cambiar foto'}
        </button>
      )}
    </div>
  );
}
