/**
 * Componente de captura fotografica para PWA movil.
 * Soporta camara trasera, seleccion desde galeria, vista previa y validacion.
 * Disenado para Android Chrome e iOS Safari.
 */
import { useState, useCallback, useRef, useEffect } from 'react';

export type CameraCaptureResult = {
  file: File;
  previewUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
};

export type CameraCaptureProps = {
  label?: string;
  initialFile?: File | null;
  maxSizeMB?: number;
  onCapture?: (result: CameraCaptureResult) => void;
  disabled?: boolean;
  className?: string;
};

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function CameraCapture({
  label = 'Tomar foto o seleccionar de la galeria',
  initialFile = null,
  maxSizeMB = 10,
  onCapture,
  disabled = false,
  className = '',
}: CameraCaptureProps) {
  const [file, setFile] = useState<File | null>(initialFile);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    initialFile ? URL.createObjectURL(initialFile) : null,
  );
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoReadyRef = useRef(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
    setCameraError(null);
    videoReadyRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      void stopStream();
    };
  }, [previewUrl, stopStream]);

  /** Adjunta el stream al elemento video una vez que ambos existen. */
  useEffect(() => {
    if (!streamRef.current || !videoRef.current) return;

    const video = videoRef.current;
    video.srcObject = streamRef.current;

    const handleLoadedMetadata = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        videoReadyRef.current = true;
      }
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);

    return () => {
      video?.removeEventListener('loadedmetadata', handleLoadedMetadata);
    };
  }, [isCameraOpen]);

  const validateFile = useCallback(
    (
      f: File,
    ): { ok: true; mime: CameraCaptureResult['mimeType'] } | { ok: false; message: string } => {
      if (!ALLOWED_TYPES.includes(f.type as CameraCaptureResult['mimeType'])) {
        return { ok: false, message: 'Usa una imagen JPG, PNG o WebP.' };
      }
      const maxBytes = maxSizeMB * 1024 * 1024;
      if (f.size > maxBytes) {
        return { ok: false, message: `La foto debe medir ${maxSizeMB} MB o menos.` };
      }
      return { ok: true, mime: f.type as CameraCaptureResult['mimeType'] };
    },
    [maxSizeMB],
  );

  const confirmFile = useCallback(
    (f: File) => {
      const validation = validateFile(f);
      if (!validation.ok) {
        setCameraError(validation.message);
        return;
      }
      const url = URL.createObjectURL(f);
      setFile(f);
      setPreviewUrl(url);
      setIsCameraOpen(false);
      if (onCapture) {
        onCapture({ file: f, previewUrl: url, mimeType: validation.mime });
      }
    },
    [validateFile, onCapture],
  );

  const openCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setIsCameraOpen(true);
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'No se pudo acceder a la camara.');
    }
  }, []);

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    if (!video || !videoReadyRef.current) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const mimeType: CameraCaptureResult['mimeType'] = 'image/jpeg';
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const detected = blob.type as CameraCaptureResult['mimeType'];
        if (!ALLOWED_TYPES.includes(detected)) {
          setCameraError('Formato de imagen no soportado por la camara.');
          return;
        }
        const f = new File([blob], `captura-${Date.now()}.${detected.split('/')[1]}`, {
          type: detected,
        });
        confirmFile(f);
        void stopStream();
      },
      mimeType,
      0.92,
    );
  }, [confirmFile, stopStream]);

  const handleFileInput = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const f = event.target.files?.[0];
      if (!f) return;
      confirmFile(f);
    },
    [confirmFile],
  );

  const removeFile = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setCameraError(null);
    stopStream();
  }, [previewUrl, stopStream]);

  const supported =
    typeof navigator.mediaDevices !== 'undefined' && !!navigator.mediaDevices.getUserMedia;

  return (
    <div className={className}>
      {file && previewUrl && (
        <div className="mb-4 relative rounded-xl border border-slate-700 bg-slate-900/50 p-3">
          <img
            src={previewUrl}
            alt="Vista previa"
            className="max-h-48 rounded-lg object-cover border border-slate-600"
          />
          <button
            type="button"
            onClick={removeFile}
            className="absolute top-2 right-2 rounded-full bg-slate-800 p-1.5 text-rose-400 hover:bg-rose-900/30"
            aria-label="Eliminar foto"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {!file && !isCameraOpen && (
        <label className="block cursor-pointer">
          <button
            type="button"
            disabled={disabled || !supported}
            onClick={openCamera}
            className={`w-full min-h-12 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700`}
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
            {label}
          </button>
          {!supported && (
            <p className="mt-1 text-xs text-slate-500">
              Camara no disponible en este navegador. Usa la seleccion de archivo a continuacion.
            </p>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={handleFileInput}
            className="hidden"
            disabled={disabled}
          />
        </label>
      )}

      {isCameraOpen && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 p-4">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-64 h-64 rounded-lg bg-black object-cover"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={capturePhoto}
              disabled={!videoRef.current || !videoReadyRef.current || !streamRef.current}
              className="min-h-12 rounded-full bg-sky-600 px-6 py-3 text-sm font-bold text-slate-950 disabled:opacity-40 hover:bg-sky-500"
            >
              Capturar
            </button>
            <button
              type="button"
              onClick={stopStream}
              className="min-h-12 rounded-full bg-slate-800 px-6 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-700"
            >
              Cancelar
            </button>
          </div>
          {cameraError && <p className="text-xs text-rose-400">{cameraError}</p>}
        </div>
      )}

      {cameraError && !isCameraOpen && file === null && (
        <p role="alert" className="text-xs text-rose-400 mt-1">
          {cameraError}
        </p>
      )}
    </div>
  );
}
