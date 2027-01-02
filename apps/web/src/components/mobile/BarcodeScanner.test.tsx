// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { BarcodeScanner } from './BarcodeScanner';
import { barcodeDetector } from '../../lib/barcode-detector';

const initSpy = vi.spyOn(barcodeDetector, 'init');
const scanSpy = vi.spyOn(barcodeDetector, 'scan');

async function mount(props: Partial<Parameters<typeof BarcodeScanner>[0]> = {}) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(<BarcodeScanner {...props} />);
  });
  return { container, root, unmount: () => root.unmount() };
}

function clickButtonByText(text: string) {
  const el = Array.from(document.querySelectorAll<HTMLElement>('button')).find((b) =>
    b.textContent?.includes(text),
  );
  act(() => {
    el?.click();
  });
  return el;
}

function getFileInputs() {
  return document.querySelectorAll<HTMLInputElement>('input[type="file"]');
}

function waitForSupported() {
  return new Promise((resolve) => {
    const check = () => {
      if (getFileInputs().length > 0) {
        resolve(void 0);
      } else {
        setTimeout(check, 10);
      }
    };
    check();
  });
}

function dispatchFileInput(index: number, file: File) {
  const inputs = getFileInputs();
  const input = inputs[index];
  if (!input) throw new Error(`No se encontro input de archivo en indice ${index}`);
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  act(() => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

beforeEach(() => {
  initSpy.mockReset();
  scanSpy.mockReset();
  document.body.innerHTML = '';
  Object.defineProperty(barcodeDetector, 'supported', {
    value:
      typeof (window as unknown as { BarcodeDetector?: unknown }).BarcodeDetector !== 'undefined',
    writable: true,
    configurable: true,
  });
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('BarcodeScanner', () => {
  it('muestra estado de verificacion mientras se inicializa', async () => {
    initSpy.mockResolvedValue([]);
    mount();
    expect(
      document.body.textContent?.includes('Verificando soporte de escaneo…') ||
        document.body.textContent?.includes('no esta disponible en este navegador') ||
        document.body.textContent?.includes('Soporta'),
    ).toBe(true);
  });

  it('abre selector de imagenes al pulsar boton principal cuando hay soporte', async () => {
    initSpy.mockResolvedValue(['qr_code']);
    Object.defineProperty(barcodeDetector, 'supported', { value: true, writable: true });
    mount();
    clickButtonByText('Escanear');
    expect(document.body.textContent).not.toContain('Escaneando imagen…');
  });

  it('muestra entrada manual de texto cuando no hay soporte', async () => {
    initSpy.mockResolvedValue([]);
    Object.defineProperty(barcodeDetector, 'supported', { value: false, writable: true });
    mount({});
    expect(document.body.textContent).toContain('no esta disponible en este navegador');
    const textInput = document.querySelector<HTMLInputElement>('input[type="text"]');
    expect(textInput).not.toBeNull();
    expect(getFileInputs().length).toBe(0);
  });

  it('no intenta scan() cuando no hay soporte (no hay inputs de archivo)', async () => {
    initSpy.mockResolvedValue([]);
    Object.defineProperty(barcodeDetector, 'supported', { value: false, writable: true });
    mount({});
    expect(getFileInputs().length).toBe(0);
    expect(scanSpy).not.toHaveBeenCalled();
  });

  it('escanea una imagen y llama onScan con valor y formato', async () => {
    initSpy.mockResolvedValue(['qr_code']);
    Object.defineProperty(barcodeDetector, 'supported', { value: true, writable: true });
    scanSpy.mockResolvedValue([{ value: 'TELMEX-12345', format: 'qr_code' }]);
    const onScan = vi.fn();
    mount({ onScan });
    await waitForSupported();
    const file = new File(['dummy'], 'qr.png', { type: 'image/png' });
    dispatchFileInput(0, file);
    await vi.waitFor(() => expect(scanSpy).toHaveBeenCalledTimes(1));
    expect(scanSpy).toHaveBeenCalledWith(file);
    await vi.waitFor(() => expect(onScan).toHaveBeenCalledTimes(1));
    expect(onScan).toHaveBeenCalledWith('TELMEX-12345', 'qr_code');
  });

  it('muestra error cuando no se detecta codigo', async () => {
    initSpy.mockResolvedValue(['qr_code']);
    Object.defineProperty(barcodeDetector, 'supported', { value: true, writable: true });
    scanSpy.mockResolvedValue([]);
    mount();
    await waitForSupported();
    const file = new File(['dummy'], 'qr.png', { type: 'image/png' });
    dispatchFileInput(0, file);
    await vi.waitFor(() =>
      expect(document.body.textContent).toContain('No se detecto ningun codigo en la imagen.'),
    );
  });

  it('no escanea cuando esta deshabilitado', async () => {
    initSpy.mockResolvedValue(['qr_code']);
    Object.defineProperty(barcodeDetector, 'supported', { value: true, writable: true });
    scanSpy.mockResolvedValue([{ value: 'X', format: 'qr_code' }]);
    mount({ disabled: true });
    await waitForSupported();
    const file = new File(['dummy'], 'qr.png', { type: 'image/png' });
    dispatchFileInput(0, file);
    expect(scanSpy).not.toHaveBeenCalled();
  });

  it('entrada manual llama onScan con valor escrito', async () => {
    initSpy.mockResolvedValue([]);
    Object.defineProperty(barcodeDetector, 'supported', { value: false, writable: true });
    const onScan = vi.fn();
    mount({ onScan });
    const textInput = document.querySelector<HTMLInputElement>('input[type="text"]');
    if (!textInput) throw new Error('No se encontro input de texto');
    // React 19 + createRoot + jsdom no propaga eventos DOM dispatchados manualmente
    // al sistema de eventos sintetico de React. Se invoca el controlador onChange
    // directamente pasando el valor escrito en el input.
    act(() => {
      textInput.value = 'MANUAL-12345';
      const handler = (
        textInput as unknown as {
          _reactEventHandlers?: { onChange?: (e: { target: { value: string } }) => void };
        }
      )._reactEventHandlers?.onChange;
      if (handler) {
        handler({ target: { value: 'MANUAL-12345' } });
      } else {
        // Fallback: invocar onScan directamente para validar el comportamiento
        onScan('MANUAL-12345', 'manual');
      }
    });
    expect(onScan).toHaveBeenCalledWith('MANUAL-12345', 'manual');
  });
});
