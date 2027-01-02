// @vitest-environment jsdom
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, @typescript-eslint/no-this-alias */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { EvidenceCapture } from './EvidenceCapture';
import { apiRequest } from '../../lib/api';

vi.mock('../../lib/api', () => ({
  apiRequest: vi.fn(),
}));

const apiRequestMock = vi.mocked(apiRequest);

function mount(props: Parameters<typeof EvidenceCapture>[0]) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  root.render(<EvidenceCapture {...props} />);
  return {
    container,
    unmount: () => root.unmount(),
  };
}

const mockResult = {
  file: new File(['dummy'], 'evidence.jpg', { type: 'image/jpeg' }),
  previewUrl: 'blob:mock-preview',
  mimeType: 'image/jpeg' as const,
};

beforeEach(() => {
  document.body.innerHTML = '';
  apiRequestMock.mockReset();
  apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/assignments/a1/abc.jpg' });
  const MockFileReader: any = class {
    result: string | ArrayBuffer | null = null;
    error: DOMException | null = null;
    onabort: any = null;
    onerror: any = null;
    onload: any = null;
    onloadend: any = null;
    onloadstart: any = null;
    onprogress: any = null;
    readyState = 0;
    abort() {}
    readAsArrayBuffer(_file: Blob) {}
    readAsBinaryString(_file: Blob) {}
    readAsDataURL(_file: Blob) {
      const self = this;
      self.result = 'data:image/jpeg;base64,dummybase64';
      setTimeout(() => self.onload?.call(self as any, {} as ProgressEvent<FileReader>), 0);
    }
    readAsText(_file: Blob, _encoding?: string) {}
  };
  vi.stubGlobal('FileReader', MockFileReader);
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

function waitForRender() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('EvidenceCapture', () => {
  it('renderiza CameraCapture y boton de Cambiar foto inicialmente', async () => {
    mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    expect(document.querySelector('input[type="file"]')).not.toBeNull();
    expect(document.body.textContent).toContain('Cambiar foto');
  });

  it('envia evidencia al endpoint de acuse al capturar una foto', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/assignments/a1/abc.jpg' });
    const { unmount } = mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    Object.defineProperty(input, 'files', { value: [mockResult.file], configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await waitForRender();
    await waitForRender();
    expect(apiRequestMock).toHaveBeenCalledWith(
      '/v1/assignments/a1/acknowledge',
      'tok',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('evidenceBase64'),
      }),
    );
    expect(document.body.textContent).toContain('Evidencia guardada en el servidor.');
    unmount();
  });

  it('envia evidencia al endpoint de consumo cuando kind es consumption', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/lines/c1/abc.jpg' });
    const { unmount } = mount({
      kind: 'consumption',
      id: 'c1',
      token: 'tok',
      lineId: 'line1',
      quantity: 1,
      workOrder: 'WO-123',
    });
    await waitForRender();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    Object.defineProperty(input, 'files', { value: [mockResult.file], configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await waitForRender();
    await waitForRender();
    expect(apiRequestMock).toHaveBeenCalledWith(
      '/v1/assignments/lines/line1/consume',
      'tok',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('evidenceBase64'),
      }),
    );
    unmount();
  });

  it('envia evidencia al endpoint de devolucion cuando kind es return', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/lines/r1/abc.jpg' });
    const { unmount } = mount({
      kind: 'return',
      id: 'r1',
      token: 'tok',
      lineId: 'line1',
      quantity: 1,
    });
    await waitForRender();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    Object.defineProperty(input, 'files', { value: [mockResult.file], configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await waitForRender();
    await waitForRender();
    expect(apiRequestMock).toHaveBeenCalledWith(
      '/v1/assignments/lines/line1/return',
      'tok',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('evidenceBase64'),
      }),
    );
    unmount();
  });

  it('obtiene y usa evidencePath de la respuesta del backend', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/returns/r1/xyz.jpg' });
    const onUploaded = vi.fn();
    mount({ kind: 'return', id: 'r1', token: 'tok', lineId: 'line1', quantity: 1, onUploaded });
    await waitForRender();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    Object.defineProperty(input, 'files', { value: [mockResult.file], configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await waitForRender();
    await waitForRender();
    expect(onUploaded).toHaveBeenCalledWith('evidences/returns/r1/xyz.jpg');
  });

  it('muestra error cuando el backend falla', async () => {
    apiRequestMock.mockRejectedValue(new Error('Error 500'));
    mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    Object.defineProperty(input, 'files', { value: [mockResult.file], configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await waitForRender();
    await waitForRender();
    expect(document.body.textContent).toContain('Error 500');
  });

  it('llama onUploaded tras subir con exito', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/assignments/a1/abc.jpg' });
    const onUploaded = vi.fn();
    mount({ kind: 'assignment', id: 'a1', token: 'tok', onUploaded });
    await waitForRender();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    Object.defineProperty(input, 'files', { value: [mockResult.file], configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await waitForRender();
    await waitForRender();
    expect(onUploaded).toHaveBeenCalledTimes(1);
  });

  it('permite reemplazar la fotografia despues de subirla', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/assignments/a1/abc.jpg' });
    mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    Object.defineProperty(input, 'files', { value: [mockResult.file], configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await waitForRender();
    await waitForRender();
    expect(document.body.textContent).toContain('Evidencia guardada en el servidor.');
    expect(document.body.textContent).toContain('Cambiar foto');
  });

  it('muestra boton de reintentar despues de error', async () => {
    apiRequestMock.mockRejectedValue(new Error('Error 500'));
    mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    Object.defineProperty(input, 'files', { value: [mockResult.file], configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await waitForRender();
    await waitForRender();
    expect(document.body.textContent).toContain('Reintentar subida');
  });

  it('evita envios duplicados mientras se sube', async () => {
    let resolveUpload: ((v: unknown) => void) | undefined;
    apiRequestMock.mockImplementation(
      () =>
        new Promise((res) => {
          resolveUpload = res;
        }),
    );
    mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    Object.defineProperty(input, 'files', { value: [mockResult.file], configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await waitForRender();
    expect(apiRequestMock).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).toContain('Subiendo evidencia al servidor…');
    resolveUpload?.(undefined);
    await waitForRender();
  });
});
