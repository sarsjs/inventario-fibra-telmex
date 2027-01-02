// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { CameraCapture } from './CameraCapture';

function mount(props: Partial<Parameters<typeof CameraCapture>[0]> = {}) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(<CameraCapture {...props} />);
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

const fakeStream = {
  getTracks: vi.fn(() => []),
} as unknown as MediaStream;

function mockGetUserMedia(stream: MediaStream) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (navigator as any).mediaDevices = {
    getUserMedia: vi.fn(async () => stream),
  };
}

beforeEach(() => {
  document.body.innerHTML = '';
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn(() => 'blob:mock-url'),
    revokeObjectURL: vi.fn(),
  } as unknown as typeof URL);
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

function simulateLoadedMetadata() {
  const video = document.querySelector('video');
  if (video) {
    Object.defineProperty(video, 'videoWidth', { value: 640, configurable: true });
    Object.defineProperty(video, 'videoHeight', { value: 480, configurable: true });
    video.dispatchEvent(new Event('loadedmetadata'));
  }
}

describe('CameraCapture', () => {
  it('muestra boton de camara y input de archivo al iniciar', () => {
    mount();
    expect(document.querySelector('input[type="file"]')).not.toBeNull();
    const buttons = document.querySelectorAll<HTMLElement>('button');
    expect(buttons.length).toBeGreaterThan(0);
  });

  it('abre camara al pulsar el boton', async () => {
    mockGetUserMedia(fakeStream);
    mount();
    await act(async () => {
      clickButtonByText('Tomar foto');
    });
    simulateLoadedMetadata();
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: 'environment' },
    });
    expect(document.querySelector('video')).not.toBeNull();
  });

  it('muestra el elemento video cuando la camara esta abierta', async () => {
    mockGetUserMedia(fakeStream);
    mount();
    await act(async () => {
      clickButtonByText('Tomar foto');
    });
    simulateLoadedMetadata();
    const video = document.querySelector('video');
    expect(video).not.toBeNull();
  });

  it('muestra error cuando se deniega el permiso de camara', async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigator as any).mediaDevices = {
      getUserMedia: vi.fn(async () => {
        throw new Error('Permiso denegado');
      }),
    };
    mount();
    await act(async () => {
      clickButtonByText('Tomar foto');
    });
    expect(document.body.textContent).toContain('Permiso denegado');
  });

  it('deshabilita boton de camara cuando no hay getUserMedia', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigator as any).mediaDevices = undefined;
    mount();
    const buttons = document.querySelectorAll<HTMLElement>('button');
    const camButton = Array.from(buttons).find((b) => b.textContent?.includes('Tomar foto'));
    expect((camButton as HTMLButtonElement | undefined)?.disabled).toBe(true);
    expect(document.body.textContent).toContain('Camara no disponible en este navegador.');
  });

  it('captura fotografia y llama onCapture', () => {
    const onCapture = vi.fn();
    mount({ onCapture });
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    const file = new File(['dummy'], 'foto.jpg', { type: 'image/jpeg' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    act(() => {
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(onCapture).toHaveBeenCalledTimes(1);
    const calls = onCapture.mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    const result = calls[0]![0] as { mimeType: string; previewUrl: string };
    expect(result.mimeType).toBe('image/jpeg');
    expect(result.previewUrl).toBe('blob:mock-url');
  });

  it('cancela y libera la camara', async () => {
    mockGetUserMedia(fakeStream);
    mount();
    await act(async () => {
      clickButtonByText('Tomar foto');
    });
    simulateLoadedMetadata();
    expect(document.querySelector('video')).not.toBeNull();
    clickButtonByText('Cancelar');
    expect(document.querySelector('video')).toBeNull();
    expect(fakeStream.getTracks).toHaveBeenCalled();
  });

  it('libera URLs temporales al desmontar con archivo', () => {
    const file = new File(['dummy'], 'foto.jpg', { type: 'image/jpeg' });
    const { unmount } = mount({ initialFile: file });
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it('muestra error si el tipo de archivo no esta permitido', () => {
    const onCapture = vi.fn();
    mount({ onCapture });
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    const file = new File(['dummy'], 'doc.pdf', { type: 'application/pdf' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    act(() => {
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(document.body.textContent).toContain('Usa una imagen JPG, PNG o WebP.');
    expect(onCapture).not.toHaveBeenCalled();
  });

  it('muestra error si el archivo excede el tamano maximo', () => {
    const onCapture = vi.fn();
    mount({ onCapture, maxSizeMB: 1 });
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('No se encontro input de archivo');
    const file = new File(['x'.repeat(2 * 1024 * 1024)], 'big.png', {
      type: 'image/png',
    });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    act(() => {
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(document.body.textContent).toContain('La foto debe medir 1 MB o menos.');
    expect(onCapture).not.toHaveBeenCalled();
  });
});
