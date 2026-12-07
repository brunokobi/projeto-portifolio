export const HINT_DELAY_MS = 20_000;
export const HINT_VISIBLE_MS = 12_000;
export const HINT_SEEN_KEY = 'jarvis-hint-seen';

type HintStorage = Pick<Storage, 'getItem' | 'setItem'>;

function safeStorage(): HintStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Sem acesso ao localStorage, trata como já visto para não repetir o balão a cada página. */
export function hintSeen(storage: HintStorage | null = safeStorage()): boolean {
  if (!storage) return true;
  try {
    return storage.getItem(HINT_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

export function markHintSeen(storage: HintStorage | null = safeStorage()): void {
  try {
    storage?.setItem(HINT_SEEN_KEY, '1');
  } catch {
    /* modo privado sem storage: nada a fazer */
  }
}

export function canShowHint(opts: { seen: boolean; onChatPage: boolean; chatOpen: boolean; crawler: boolean }): boolean {
  return !opts.seen && !opts.onChatPage && !opts.chatOpen && !opts.crawler;
}
