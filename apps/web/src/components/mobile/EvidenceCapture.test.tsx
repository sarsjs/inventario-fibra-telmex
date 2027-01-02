// @vitest-environment jsdom
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { EvidenceCapture } from './EvidenceCapture';
import { apiRequest } from '../../lib/api';

vi.mock('../../lib/api', () => ({
  apiRequest: vi.fn(),
}));

const apiRequestMock = vi.mocked(apiRequest);

const mockResult = {
  file: new File(['dummy'], 'evidence.jpg', { type: 'image/jpeg' }),
  previewUrl: 'blob:mock-preview',
  mimeType: 'image/jpeg' as const,
};

let container: HTMLDivElement | null = null;
let root: ReturnType<typeof createRoot> | null = null;

function mount(props: Parameters<typeof EvidenceCapture>[0]) {
  if (root) {
    try {
      root.unmount();
    } catch {
      /* ignore */
    }
    root = null;
  }
  if (container && container.parentNode) {
    try {
      container.parentNode.removeChild(container);
    } catch {
      /* ignore */
    }
  }
  document.body.innerHTML = '';
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  root.render(<EvidenceCapture {...props} />);
  return {
    container,
    unmount: () => {
      try {
        root?.unmount();
      } catch {
        /* ignore */
      }
    },
  };
}

function dispatchFileInput(file: File) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error('No se encontro input de archivo');
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function clickButtonByText(text: string) {
  const el = Array.from(document.querySelectorAll<HTMLElement>('button')).find((b) =>
    b.textContent?.includes(text),
  );
  if (!el) throw new Error(`No se encontro boton con texto: ${text}`);
  el.click();
}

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
      this.result = 'data:image/jpeg;base64,dummybase64';
      setTimeout(() => this.onload?.call(this as any, {} as ProgressEvent<FileReader>), 0);
    }
    readAsText(_file: Blob, _encoding?: string) {}
  };
  vi.stubGlobal('FileReader', MockFileReader);
});

afterEach(() => {
  if (root) {
    try {
      root.unmount();
    } catch {
      /* ignore */
    }
    root = null;
  }
  if (container && container.parentNode) {
    try {
      container.parentNode.removeChild(container);
    } catch {
      /* ignore */
    }
  }
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  container = null;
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

  it('NO envia evidencia automaticamente al capturar una foto (flujo seguro)', async () => {
    mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    dispatchFileInput(mockResult.file);
    await waitForRender();
    await waitForRender();
    // Despues de capturar, no se debe haber llamado a apiRequest todavía.
    expect(apiRequestMock).not.toHaveBeenCalled();
    // Debe mostrarse el boton de confirmar.
    expect(document.body.textContent).toContain('Confirmar evidencia');
    // No debe mostrar "Evidencia guardada en el servidor" todavia.
    expect(document.body.textContent).not.toContain('Evidencia guardada en el servidor.');
  });

  it('envia evidencia al endpoint de acuse solo despues de confirmar', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/assignments/a1/abc.jpg' });
    mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    dispatchFileInput(mockResult.file);
    await waitForRender();
    await waitForRender();
    expect(apiRequestMock).not.toHaveBeenCalled();

    clickButtonByText('Confirmar evidencia');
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
  });

  it('envia evidencia al endpoint de consumo cuando kind es consumption y se confirma', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/lines/c1/abc.jpg' });
    mount({
      kind: 'consumption',
      id: 'c1',
      token: 'tok',
      lineId: 'line1',
      quantity: 1,
      workOrder: 'WO-123',
    });
    await waitForRender();
    dispatchFileInput(mockResult.file);
    await waitForRender();
    await waitForRender();
    expect(apiRequestMock).not.toHaveBeenCalled();

    clickButtonByText('Confirmar evidencia');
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
  });

  it('envia evidencia al endpoint de devolucion cuando kind es return y se confirma', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/lines/r1/abc.jpg' });
    mount({
      kind: 'return',
      id: 'r1',
      token: 'tok',
      lineId: 'line1',
      quantity: 1,
    });
    await waitForRender();
    dispatchFileInput(mockResult.file);
    await waitForRender();
    await waitForRender();
    expect(apiRequestMock).not.toHaveBeenCalled();

    clickButtonByText('Confirmar evidencia');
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
  });

  it('obtiene y usa evidencePath de la respuesta del backend tras confirmar', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/returns/r1/xyz.jpg' });
    const onUploaded = vi.fn();
    mount({ kind: 'return', id: 'r1', token: 'tok', lineId: 'line1', quantity: 1, onUploaded });
    await waitForRender();
    dispatchFileInput(mockResult.file);
    await waitForRender();
    await waitForRender();

    clickButtonByText('Confirmar evidencia');
    await waitForRender();
    await waitForRender();

    expect(onUploaded).toHaveBeenCalledWith('evidences/returns/r1/xyz.jpg');
  });

  it('muestra error cuando el backend falla tras confirmar', async () => {
    apiRequestMock.mockRejectedValue(new Error('Error 500'));
    mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    dispatchFileInput(mockResult.file);
    await waitForRender();
    await waitForRender();

    clickButtonByText('Confirmar evidencia');
    await waitForRender();
    await waitForRender();

    expect(document.body.textContent).toContain('Error 500');
    expect(document.body.textContent).toContain('Reintentar subida');
  });

  it('llama onUploaded tras subir con exito tras confirmar', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/assignments/a1/abc.jpg' });
    const onUploaded = vi.fn();
    mount({ kind: 'assignment', id: 'a1', token: 'tok', onUploaded });
    await waitForRender();
    dispatchFileInput(mockResult.file);
    await waitForRender();
    await waitForRender();

    clickButtonByText('Confirmar evidencia');
    await waitForRender();
    await waitForRender();

    expect(onUploaded).toHaveBeenCalledTimes(1);
  });

  it('permite reemplazar la fotografia despues de subirla', async () => {
    apiRequestMock.mockResolvedValue({ evidencePath: 'evidences/assignments/a1/abc.jpg' });
    mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    dispatchFileInput(mockResult.file);
    await waitForRender();
    await waitForRender();

    clickButtonByText('Confirmar evidencia');
    await waitForRender();
    await waitForRender();

    expect(document.body.textContent).toContain('Evidencia guardada en el servidor.');
    expect(document.body.textContent).toContain('Cambiar foto');
  });

  it('muestra boton de reintentar despues de error tras confirmar', async () => {
    apiRequestMock.mockRejectedValue(new Error('Error 500'));
    mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    dispatchFileInput(mockResult.file);
    await waitForRender();
    await waitForRender();

    clickButtonByText('Confirmar evidencia');
    await waitForRender();
    await waitForRender();

    expect(document.body.textContent).toContain('Reintentar subida');
  });

  it('evita envios duplicados mientras se sube tras confirmar', async () => {
    let resolveUpload: ((v: unknown) => void) | undefined;
    apiRequestMock.mockImplementation(
      () =>
        new Promise((res) => {
          resolveUpload = res;
        }),
    );
    mount({ kind: 'assignment', id: 'a1', token: 'tok' });
    await waitForRender();
    dispatchFileInput(mockResult.file);
    await waitForRender();
    await waitForRender();

    clickButtonByText('Confirmar evidencia');
    await waitForRender();
    expect(apiRequestMock).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).toContain('Subiendo evidencia al servidor…');

    resolveUpload?.(undefined);
    await waitForRender();
  });
});
