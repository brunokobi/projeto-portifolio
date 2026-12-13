import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ChakraProvider } from '@chakra-ui/react';
import { ChatWidget } from '../index';
import { SUGGESTIONS } from '../suggestions';
import { speak } from '../../../utils/textToSpeech';
import { generateGreeting } from '../../../utils/generateGreeting';

vi.mock('../../../utils/generateGreeting', () => ({
  generateGreeting: vi.fn(() => Promise.resolve({ text: 'Boa tarde! Eu sou o JARVIS.', mood: null })),
}));
vi.mock('../../../utils/textToSpeech', () => ({
  speak: vi.fn(() => Promise.resolve()),
  stopSpeech: vi.fn(),
}));

const renderWidget = () =>
  render(
    <ChakraProvider>
      <ChatWidget />
    </ChakraProvider>
  );

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 0));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

describe('ChatWidget', () => {
  it('mostra a saudação e as sugestões de pergunta', async () => {
    vi.stubGlobal('fetch', vi.fn());
    renderWidget();
    await waitFor(() => expect(screen.getByText('Boa tarde! Eu sou o JARVIS.')).toBeInTheDocument());
    for (const s of SUGGESTIONS) expect(screen.getByRole('button', { name: s })).toBeInTheDocument();
  });

  it('envia a sugestão, mostra o indicador de digitando e formata a resposta', async () => {
    let resolveFetch: (v: unknown) => void = () => {};
    vi.stubGlobal('fetch', vi.fn(() => new Promise((r) => (resolveFetch = r))));
    renderWidget();

    fireEvent.click(screen.getByRole('button', { name: SUGGESTIONS[0] }));

    expect(screen.getByText(SUGGESTIONS[0])).toBeInTheDocument();
    expect(screen.getByLabelText('JARVIS está digitando')).toBeInTheDocument();
    expect(screen.getByText('Pensando...')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: SUGGESTIONS[1] })).toBeNull();

    resolveFetch({ ok: true, json: () => Promise.resolve({ output: 'O Bruno é **dev full stack**.' }) });

    await waitFor(() => expect(screen.getByText('dev full stack').tagName).toBe('STRONG'));
    expect(screen.queryByLabelText('JARVIS está digitando')).toBeNull();
  });

  it('o rosto faz coração com elogio e chora quando a resposta é de erro', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: false, statusText: 'Bad Gateway' })));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = renderWidget();
    const face = () => container.querySelector('canvas[data-state]')!;

    fireEvent.change(screen.getByPlaceholderText('Digite sua pergunta...'), { target: { value: 'valeu, muito bom!' } });
    fireEvent.submit(screen.getByPlaceholderText('Digite sua pergunta...').closest('form')!);
    expect(face().getAttribute('data-reaction')).toBe('heart');

    await waitFor(() => expect(face().getAttribute('data-reaction')).toBe('cry'));
  });

  it('o rosto mostra o tempo de quem está conversando', async () => {
    vi.stubGlobal('fetch', vi.fn());
    vi.mocked(generateGreeting).mockResolvedValueOnce({
      text: 'Boa tarde! Em Serra agora faz 22°C, com chuva. Chuva por aí, hein?',
      mood: 'rain',
    });
    const { container } = renderWidget();
    await waitFor(() => expect(screen.getByText(/Chuva por aí/)).toBeInTheDocument());
    expect(container.querySelector('canvas[data-state]')).toHaveAttribute('data-weather', 'rain');
  });

  it('ri de cócegas com o mouse em cima do rosto', () => {
    vi.stubGlobal('fetch', vi.fn());
    const { container } = renderWidget();
    const face = container.querySelector('canvas[data-state]')!;
    fireEvent.pointerEnter(face);
    expect(face.getAttribute('data-tickled')).toBe('laugh');
    fireEvent.pointerLeave(face);
    expect(face.getAttribute('data-tickled')).toBe('false');
  });

  it('fica bravo com cócegas demais', () => {
    vi.stubGlobal('fetch', vi.fn());
    const { container } = renderWidget();
    const face = container.querySelector('canvas[data-state]')!;
    for (let k = 0; k < 3; k++) {
      fireEvent.pointerEnter(face);
      fireEvent.pointerLeave(face);
    }
    fireEvent.pointerEnter(face);
    expect(face.getAttribute('data-tickled')).toBe('angry');
  });

  it('cochila depois de 2 minutos parado e acorda com o mouse', async () => {
    vi.stubGlobal('fetch', vi.fn());
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    try {
      const { container } = renderWidget();
      const face = () => container.querySelector('canvas[data-state]')!;
      act(() => {
        vi.advanceTimersByTime(2 * 60 * 1000 + 5000);
      });
      expect(face().getAttribute('data-sleeping')).toBe('true');
      expect(screen.getByText('Cochilando... mexa o mouse')).toBeInTheDocument();
      act(() => {
        window.dispatchEvent(new Event('pointermove'));
      });
      expect(face().getAttribute('data-sleeping')).toBe('false');
    } finally {
      vi.useRealTimers();
    }
  });

  it('esconde o microfone quando o navegador não tem reconhecimento de voz', () => {
    vi.stubGlobal('fetch', vi.fn());
    renderWidget();
    expect(screen.queryByRole('button', { name: 'Perguntar por voz' })).toBeNull();
  });

  it('envia a pergunta falada quando o reconhecimento termina', async () => {
    const fetchMock = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ output: 'Oi!' }) }));
    vi.stubGlobal('fetch', fetchMock);
    let instance: { onresult: (e: unknown) => void; onend: () => void } | null = null;
    class FakeRecognition {
      lang = '';
      interimResults = false;
      continuous = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror = null;
      onend: (() => void) | null = null;
      start = vi.fn();
      stop = vi.fn();
      abort = vi.fn();
      constructor() {
        instance = this as never;
      }
    }
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRecognition;
    renderWidget();

    fireEvent.click(screen.getByRole('button', { name: 'Perguntar por voz' }));
    expect(screen.getByText('Ouvindo...')).toBeInTheDocument();

    instance!.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'quem é o Bruno' } }] });
    instance!.onend();

    await waitFor(() => expect(screen.getByText('Oi!')).toBeInTheDocument());
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(body.chatInput).toBe('quem é o Bruno');
  });

  it('grava, transcreve no Whisper e envia a pergunta', async () => {
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        url.includes('whisper')
          ? { ok: true, json: () => Promise.resolve({ text: ' quem é o Bruno [BLANK_AUDIO]\n' }) }
          : { ok: true, json: () => Promise.resolve({ output: 'Oi!' }) }
      )
    );
    vi.stubGlobal('fetch', fetchMock);
    let recorder: { onstop: () => void; ondataavailable: (e: { data: Blob }) => void } | null = null;
    class FakeRecorder {
      state = 'inactive';
      mimeType = 'audio/webm';
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      constructor() {
        recorder = this as never;
      }
      start() {
        this.state = 'recording';
      }
      stop() {
        this.state = 'inactive';
        this.ondataavailable?.({ data: new Blob(['audio'], { type: 'audio/webm' }) });
        this.onstop?.();
      }
    }
    vi.stubGlobal('MediaRecorder', FakeRecorder);
    const stream = { getTracks: () => [{ stop: vi.fn() }] };
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(() => Promise.resolve(stream)) },
    });
    renderWidget();

    fireEvent.click(screen.getByRole('button', { name: 'Perguntar por voz' }));
    await waitFor(() => expect(screen.getByText('Ouvindo...')).toBeInTheDocument());
    expect(recorder).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Parar de ouvir' }));

    await waitFor(() => expect(screen.getByText('Oi!')).toBeInTheDocument());
    const [whisperUrl] = fetchMock.mock.calls[0] as unknown as [string];
    expect(whisperUrl).toBe('https://whisper.brunokobi.tech/inference');
    const body = JSON.parse((fetchMock.mock.calls[1] as unknown as [string, { body: string }])[1].body);
    expect(body.chatInput).toBe('quem é o Bruno');
    delete (navigator as unknown as Record<string, unknown>).mediaDevices;
  });
  it('volta a ouvir sozinho depois de responder uma pergunta falada, e para depois de uma digitada', async () => {
    vi.mocked(speak).mockImplementation(async ({ onEnd }) => {
      setTimeout(() => onEnd?.(), 0);
    });
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        url.includes('whisper')
          ? { ok: true, json: () => Promise.resolve({ text: 'quem é o Bruno' }) }
          : { ok: true, json: () => Promise.resolve({ output: 'Oi!' }) }
      )
    );
    vi.stubGlobal('fetch', fetchMock);
    class FakeRecorder {
      state = 'inactive';
      mimeType = 'audio/webm';
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start() {
        this.state = 'recording';
      }
      stop() {
        this.state = 'inactive';
        this.ondataavailable?.({ data: new Blob(['audio'], { type: 'audio/webm' }) });
        this.onstop?.();
      }
    }
    vi.stubGlobal('MediaRecorder', FakeRecorder);
    const getUserMedia = vi.fn(() => Promise.resolve({ getTracks: () => [{ stop: vi.fn() }] }));
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
    renderWidget();

    fireEvent.click(screen.getByRole('button', { name: 'Perguntar por voz' }));
    await waitFor(() => expect(screen.getByText('Ouvindo...')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Parar de ouvir' }));
    await waitFor(() => expect(screen.getByText('Oi!')).toBeInTheDocument());

    await waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Parar de ouvir' })).toBeInTheDocument());
    expect(screen.queryByRole('alert')).toBeNull();

    // Pergunta digitada encerra a conversa por voz: depois da resposta o microfone fica fechado.
    fireEvent.click(screen.getByRole('button', { name: 'Parar de ouvir' }));
    await waitFor(() => expect(screen.getAllByText('Oi!')).toHaveLength(2));
    await waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(3));
    fireEvent.change(screen.getByLabelText('Mensagem para o JARVIS'), { target: { value: 'e os projetos?' } });
    fireEvent.submit(screen.getByLabelText('Mensagem para o JARVIS').closest('form')!);
    await waitFor(() => expect(screen.getAllByText('Oi!')).toHaveLength(3));
    await new Promise((r) => setTimeout(r, 30));
    expect(getUserMedia).toHaveBeenCalledTimes(3);
    delete (navigator as unknown as Record<string, unknown>).mediaDevices;
    vi.mocked(speak).mockImplementation(() => Promise.resolve());
  });
});
