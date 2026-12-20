import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildChatAlert, registerAlert, resetAlertSessions } from '../lib/chatAlert';
import handler, { locationFromGeo } from '../edge-functions/jarvis-chat';

const geo = { city: 'Serra', subdivision: { code: 'ES' }, country: { code: 'BR' } };

const callHandler = async (body: object, waitUntil?: (p: Promise<unknown>) => void) => {
  const res = await handler(
    new Request('https://brunokobi.tech/api/jarvis-chat', { method: 'POST', body: JSON.stringify(body) }),
    { geo, waitUntil }
  );
  return { status: res.status, text: await res.text() };
};

describe('buildChatAlert', () => {
  it('monta a mensagem com pergunta, resposta, local e sessão curta', () => {
    const text = buildChatAlert({
      sessionId: '1234567890abcdef',
      question: 'Quem é o Bruno?',
      answer: 'O Bruno é **dev**.',
      location: 'Serra, ES — BR',
      isNewConversation: true,
    });
    expect(text).toContain('nova conversa');
    expect(text).toContain('🌍 Serra, ES — BR');
    expect(text).toContain('🆔 12345678');
    expect(text).toContain('👤 Visitante: Quem é o Bruno?');
    expect(text).toContain('💬 JARVIS: O Bruno é **dev**.');
  });

  it('corta textos muito longos', () => {
    const text = buildChatAlert({ sessionId: 's', question: 'a'.repeat(5000), isNewConversation: false });
    expect(text.length).toBeLessThan(1700);
    expect(text).toContain('…');
  });

  it('avisa quando o n8n falha', () => {
    expect(buildChatAlert({ sessionId: 's', question: 'oi', failedStatus: 500, isNewConversation: false })).toContain(
      'n8n respondeu 500'
    );
  });
});

describe('registerAlert', () => {
  beforeEach(() => resetAlertSessions());

  it('marca a primeira mensagem como nova conversa', () => {
    expect(registerAlert('a', 0)).toEqual({ allowed: true, isNew: true });
    expect(registerAlert('a', 1)).toEqual({ allowed: true, isNew: false });
  });

  it('bloqueia depois de 30 avisos na mesma hora e libera na hora seguinte', () => {
    for (let i = 0; i < 30; i++) registerAlert('b', i);
    expect(registerAlert('b', 31).allowed).toBe(false);
    expect(registerAlert('b', 60 * 60 * 1000 + 100).allowed).toBe(true);
  });
});

describe('locationFromGeo', () => {
  it('lê cidade, estado e país do geo da Netlify', () => {
    expect(locationFromGeo(geo)).toBe('Serra, ES — BR');
  });

  it('ignora geo ausente ou vazio', () => {
    expect(locationFromGeo(undefined)).toBeUndefined();
    expect(locationFromGeo({})).toBeUndefined();
  });
});

describe('jarvis-chat (edge) com aviso no Telegram', () => {
  beforeEach(() => {
    resetAlertSessions();
    process.env.N8N_WEBHOOK_URL = 'https://n8n.test/webhook/chat';
    process.env.TELEGRAM_BOT_TOKEN = 'TOKEN';
    process.env.TELEGRAM_CHAT_ID = '42';
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
  });

  it('envia pergunta e resposta ao Telegram em texto puro e devolve a resposta do n8n intacta', async () => {
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        url.includes('api.telegram.org')
          ? new Response('{"ok":true}', { status: 200 })
          : new Response('{"output":"Oi, eu sou o JARVIS"}', { status: 200 })
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await callHandler({ chatInput: 'Quem é o *Bruno_?', sessionId: 'abcdef123456' });

    expect(res.status).toBe(200);
    expect(JSON.parse(res.text)).toEqual({ output: 'Oi, eu sou o JARVIS' });
    const telegramCall = fetchMock.mock.calls.find(([u]) => u.includes('api.telegram.org')) as unknown as [
      string,
      { body: string },
    ];
    expect(telegramCall[0]).toBe('https://api.telegram.org/botTOKEN/sendMessage');
    const sent = JSON.parse(telegramCall[1].body);
    expect(sent.chat_id).toBe('42');
    expect(sent.parse_mode).toBeUndefined();
    expect(sent.text).toContain('Quem é o *Bruno_?');
    expect(sent.text).toContain('Oi, eu sou o JARVIS');
    expect(sent.text).toContain('Serra, ES — BR');
  });

  it('não derruba o chat se o Telegram falhar', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        url.includes('api.telegram.org')
          ? Promise.reject(new Error('telegram fora do ar'))
          : Promise.resolve(new Response('{"output":"Resposta"}', { status: 200 }))
      )
    );

    const res = await callHandler({ chatInput: 'oi', sessionId: 's1' });

    expect(res.status).toBe(200);
    expect(JSON.parse(res.text).output).toBe('Resposta');
  });

  it('não chama o Telegram quando o bot não está configurado', async () => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    const fetchMock = vi.fn(() => Promise.resolve(new Response('{"output":"ok"}', { status: 200 })));
    vi.stubGlobal('fetch', fetchMock);

    await callHandler({ chatInput: 'oi', sessionId: 's2' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('devolve JSON sem output (e avisa no Telegram) quando o n8n falha', async () => {
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        url.includes('api.telegram.org')
          ? new Response('{"ok":true}', { status: 200 })
          : new Response('{"message":"Error in workflow"}', { status: 500 })
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await callHandler({ chatInput: 'oi', sessionId: 's3' });

    expect(res.status).toBe(200);
    const data = JSON.parse(res.text);
    expect(data.output).toBeUndefined();
    expect(data.status).toBe(500);
    const telegramCall = fetchMock.mock.calls.find(([u]) => u.includes('api.telegram.org')) as unknown as [
      string,
      { body: string },
    ];
    expect(JSON.parse(telegramCall[1].body).text).toContain('n8n respondeu 500');
  });

  it('entrega a resposta antes do aviso quando a Netlify oferece waitUntil', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('{"output":"ok"}', { status: 200 }))));
    const pending: Promise<unknown>[] = [];

    const res = await callHandler({ chatInput: 'oi', sessionId: 's4' }, (p) => pending.push(p));

    expect(JSON.parse(res.text).output).toBe('ok');
    expect(pending).toHaveLength(1);
    await Promise.all(pending);
  });

  it('recusa GET e responde ao preflight', async () => {
    const get = await handler(new Request('https://brunokobi.tech/api/jarvis-chat'));
    expect(get.status).toBe(405);
    const options = await handler(new Request('https://brunokobi.tech/api/jarvis-chat', { method: 'OPTIONS' }));
    expect(options.status).toBe(200);
  });
});
