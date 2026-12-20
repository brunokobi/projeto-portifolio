import { buildChatAlert, registerAlert, sendTelegramText } from '../lib/chatAlert.ts';

/**
 * Proxy do chat do JARVIS para o webhook público do workflow
 * "chatBruno - JARVIS (perfil único)" no n8n (self-hosted, VPS Oracle).
 * Mantém a URL real do n8n fora do bundle do frontend.
 *
 * Por que Edge Function e não Netlify Function: a function comum é cortada
 * em ~10 s (504), e o modelo gratuito do OpenRouter leva de 15 a 45 s para
 * responder. A Edge Function não tem esse corte; a única regra é mandar os
 * cabeçalhos em até 40 s. Por isso a resposta é um stream: os cabeçalhos
 * saem na hora, um espaço a cada 10 s mantém a conexão viva e, no fim, vem o
 * JSON do n8n. Espaços antes do JSON não atrapalham o `response.json()`.
 *
 * Contrato (definido pelo Chat Trigger do n8n):
 * - Request:  POST { chatInput: string, sessionId: string }
 * - Response: 200 com JSON { output: string }. Em falha do n8n, o status
 *   continua 200 (já foi enviado no início do stream) e o JSON vem sem
 *   `output`, com { error, status } — o ChatWidget mostra a mensagem padrão.
 *
 * Env (variáveis do Netlify): N8N_WEBHOOK_URL (obrigatória),
 * TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID (opcionais: cada pergunta e resposta
 * vai para o Telegram do Bruno, com limite por conversa; falha no Telegram
 * não afeta o chat).
 */

const N8N_TIMEOUT_MS = 55_000;
const HEARTBEAT_MS = 10_000;

interface EdgeContext {
  geo?: { city?: string; subdivision?: { code?: string }; country?: { code?: string } };
  waitUntil?: (promise: Promise<unknown>) => void;
}

declare const Netlify: { env: { get(name: string): string | undefined } } | undefined;

function env(name: string): string | undefined {
  if (typeof Netlify !== 'undefined') return Netlify.env.get(name);
  return typeof process !== 'undefined' ? process.env[name] : undefined;
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export function locationFromGeo(geo: EdgeContext['geo']): string | undefined {
  if (!geo) return undefined;
  const parts = [geo.city, geo.subdivision?.code].filter(Boolean).join(', ');
  return [parts, geo.country?.code].filter(Boolean).join(' — ') || undefined;
}

function readChatInput(body: string): { question: string; sessionId: string } {
  try {
    const parsed = JSON.parse(body || '{}') as { chatInput?: unknown; sessionId?: unknown };
    return {
      question: typeof parsed.chatInput === 'string' ? parsed.chatInput : '',
      sessionId: typeof parsed.sessionId === 'string' && parsed.sessionId ? parsed.sessionId : 'sem-sessao',
    };
  } catch {
    return { question: '', sessionId: 'sem-sessao' };
  }
}

function readAnswer(text: string): string | undefined {
  try {
    const parsed = JSON.parse(text) as { output?: unknown };
    return typeof parsed.output === 'string' ? parsed.output : undefined;
  } catch {
    return undefined;
  }
}

async function notifyTelegram(
  question: string,
  sessionId: string,
  location: string | undefined,
  result: { answer?: string; failedStatus?: number }
) {
  const token = env('TELEGRAM_BOT_TOKEN');
  const chatId = env('TELEGRAM_CHAT_ID');
  if (!token || !chatId || !question) return;
  const { allowed, isNew } = registerAlert(sessionId);
  if (!allowed) return;
  await sendTelegramText(
    token,
    chatId,
    buildChatAlert({ sessionId, question, ...result, location, isNewConversation: isNew })
  );
}

/** Chama o n8n e devolve o corpo a enviar ao navegador + o que vai para o Telegram. */
async function askN8n(webhookUrl: string, body: string): Promise<{ text: string; answer?: string; failedStatus?: number }> {
  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(N8N_TIMEOUT_MS),
    });
    const text = await res.text();
    const answer = res.ok ? readAnswer(text) : undefined;
    if (answer !== undefined) return { text, answer };
    console.error('[jarvis-chat] n8n respondeu', res.status, text.slice(0, 300));
    return { text: JSON.stringify({ error: 'n8n error', status: res.status }), failedStatus: res.status };
  } catch (error) {
    console.error('[jarvis-chat] Erro ao chamar o webhook n8n:', error);
    return {
      text: JSON.stringify({ error: 'n8n webhook unreachable', status: 502 }),
      failedStatus: 502,
    };
  }
}

export default async function handler(request: Request, context: EdgeContext = {}): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response('', { status: 200, headers: corsHeaders });
  if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: corsHeaders });

  const webhookUrl = env('N8N_WEBHOOK_URL');
  if (!webhookUrl) {
    console.error('[jarvis-chat] N8N_WEBHOOK_URL não configurada');
    return new Response(JSON.stringify({ error: 'N8N_WEBHOOK_URL not configured' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const body = await request.text();
  const { question, sessionId } = readChatInput(body);
  const location = locationFromGeo(context.geo);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encoder.encode(' '));
      const heartbeat = setInterval(() => controller.enqueue(encoder.encode(' ')), HEARTBEAT_MS);
      const result = await askN8n(webhookUrl, body);
      clearInterval(heartbeat);
      controller.enqueue(encoder.encode(result.text));
      controller.close();

      const alert = notifyTelegram(question, sessionId, location, result.failedStatus
        ? { failedStatus: result.failedStatus }
        : { answer: result.answer });
      if (context.waitUntil) context.waitUntil(alert);
      else await alert;
    },
  });

  return new Response(stream, {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export const config = { path: '/api/jarvis-chat' };
