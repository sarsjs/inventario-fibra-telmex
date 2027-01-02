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
  await act(async () => {
    root.render(<BarcodeScanner {...props} />);
    await new Promise((resolve) => setTimeout(resolve, 0));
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
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('BarcodeScanner', () => {
  it('muestra estado de verificacion mientras se inicializa', async () => {
    initSpy.mockResolvedValue([]);
    await mount();
    expect(document.body.textContent).toContain('Verificando soporte de escaneo…');
  });

  it('abre selector de imagenes al pulsar boton principal cuando hay soporte', async () => {
    initSpy.mockResolvedValue(['qr_code']);
    Object.defineProperty(barcodeDetector, 'supported', { value: true, writable: true });
    await mount();
    clickButtonByText('Escanear');
    expect(document.body.textContent).not.toContain('Escaneando imagen…');
  });

  it('muestra entrada manual de texto cuando no hay soporte', async () => {
    initSpy.mockResolvedValue([]);
    Object.defineProperty(barcodeDetector, 'supported', { value: false, writable: true });
    await mount({});
    expect(document.body.textContent).toContain('no esta disponible en este navegador');
    const textInput = document.querySelector<HTMLInputElement>('input[type="text"]');
    expect(textInput).not.toBeNull();
    expect(getFileInputs().length).toBe(0);
  });

  it('no intenta scan() cuando no hay soporte', async () => {
    initSpy.mockResolvedValue([]);
    Object.defineProperty(barcodeDetector, 'supported', { value: false, writable: true });
    await mount({});
    const file = new File(['dummy'], 'qr.png', { type: 'image/png' });
    dispatchFileInput(0, file);
    expect(scanSpy).not.toHaveBeenCalled();
  });

  it('escanea una imagen y llama onScan con valor y formato', async () => {
    initSpy.mockResolvedValue(['qr_code']);
    Object.defineProperty(barcodeDetector, 'supported', { value: true, writable: true });
    scanSpy.mockResolvedValue([{ value: 'TELMEX-12345', format: 'qr_code' }]);
    const onScan = vi.fn();
    await mount({ onScan });
    const file = new File(['dummy'], 'qr.png', { type: 'image/png' });
    dispatchFileInput(0, file);
    expect(scanSpy).toHaveBeenCalledWith(file);
    expect(onScan).toHaveBeenCalledWith('TELMEX-12345', 'qr_code');
  });

  it('muestra error cuando no se detecta codigo', async () => {
    initSpy.mockResolvedValue(['qr_code']);
    Object.defineProperty(barcodeDetector, 'supported', { value: true, writable: true });
    scanSpy.mockResolvedValue([]);
    await mount();
    const file = new File(['dummy'], 'qr.png', { type: 'image/png' });
    dispatchFileInput(0, file);
    expect(document.body.textContent).toContain('No se detecto ningun codigo en la imagen.');
  });

  it('no escanea cuando esta deshabilitado', async () => {
    initSpy.mockResolvedValue(['qr_code']);
    Object.defineProperty(barcodeDetector, 'supported', { value: true, writable: true });
    scanSpy.mockResolvedValue([{ value: 'X', format: 'qr_code' }]);
    await mount({ disabled: true });
    const file = new File(['dummy'], 'qr.png', { type: 'image/png' });
    dispatchFileInput(0, file);
    expect(scanSpy).not.toHaveBeenCalled();
  });

  it('entrada manual llama onScan con valor escrito', async () => {
    initSpy.mockResolvedValue([]);
    Object.defineProperty(barcodeDetector, 'supported', { value: false, writable: true });
    const onScan = vi.fn();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(<BarcodeScanner onScan={onScan} />);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    const textInput = document.querySelector<HTMLInputElement>('input[type="text"]');
    if (!textInput) throw new Error('No se encontro input de texto');
    textInput.value = 'MANUAL-12345';
    act(() => {
      textInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(onScan).toHaveBeenCalledWith('MANUAL-12345', 'manual');
    root.unmount();
  });
});
