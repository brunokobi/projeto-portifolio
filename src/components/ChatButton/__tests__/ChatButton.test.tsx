import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ChakraProvider } from '@chakra-ui/react';
import { IntlProvider } from 'react-intl';
import { MemoryRouter } from 'react-router-dom';
import messages from '../../../i18n/messages/pt.json';
import { ChatButton } from '..';
import { HINT_DELAY_MS, HINT_SEEN_KEY, HINT_VISIBLE_MS } from '../hint';
import { track } from '../../../utils/track';

vi.mock('../../ChatWidget', () => ({ ChatWidget: () => null }));
vi.mock('../../../utils/track', () => ({ track: vi.fn() }));

const renderAt = (path: string) =>
  render(
    <ChakraProvider>
      <IntlProvider locale="pt" messages={messages}>
        <MemoryRouter initialEntries={[path]}>
          <ChatButton />
        </MemoryRouter>
      </IntlProvider>
    </ChakraProvider>
  );

describe('ChatButton', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(track).mockClear();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  });
  afterEach(() => vi.useRealTimers());

  it('mostra o rosto do JARVIS no botão flutuante', () => {
    renderAt('/');
    const button = screen.getByRole('button', { name: 'Abrir chat' });
    expect(button.querySelector('canvas[data-state="idle"]')).not.toBeNull();
    expect(button.querySelector('img')).toBeNull();
  });

  it('depois de 20 s chama o visitante uma única vez, piscando e acenando', () => {
    renderAt('/');
    expect(screen.queryByText(/Posso ajudar/)).toBeNull();
    act(() => vi.advanceTimersByTime(HINT_DELAY_MS));
    expect(screen.getByText(/Posso ajudar/)).toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'Abrir chat' });
    expect(button).toHaveAttribute('data-waving', 'true');
    expect(button.querySelector('canvas')).toHaveAttribute('data-reaction', 'wink');
    expect(localStorage.getItem(HINT_SEEN_KEY)).toBe('1');
    expect(track).toHaveBeenCalledWith({ event: 'jarvis_hint_shown', page: '/' });
    act(() => vi.advanceTimersByTime(HINT_VISIBLE_MS));
    expect(screen.queryByText(/Posso ajudar/)).toBeNull();
  });

  it('não chama de novo quem já viu o balão, nem na página do chat', () => {
    localStorage.setItem(HINT_SEEN_KEY, '1');
    const { unmount } = renderAt('/');
    act(() => vi.advanceTimersByTime(HINT_DELAY_MS * 2));
    expect(screen.queryByText(/Posso ajudar/)).toBeNull();
    unmount();
    localStorage.clear();
    renderAt('/chat');
    act(() => vi.advanceTimersByTime(HINT_DELAY_MS * 2));
    expect(screen.queryByText(/Posso ajudar/)).toBeNull();
  });

  it('clicar no balão abre o chat; o X só fecha o balão', () => {
    renderAt('/projects');
    act(() => vi.advanceTimersByTime(HINT_DELAY_MS));
    fireEvent.click(screen.getByRole('button', { name: 'Fechar aviso' }));
    expect(screen.queryByText(/Posso ajudar/)).toBeNull();
    expect(track).not.toHaveBeenCalledWith(expect.objectContaining({ event: 'jarvis_opened_from_hint' }));
  });

  it('o balão abre o chat e registra de onde veio', () => {
    renderAt('/projects');
    act(() => vi.advanceTimersByTime(HINT_DELAY_MS));
    fireEvent.click(screen.getByText(/Posso ajudar/));
    expect(track).toHaveBeenCalledWith({ event: 'jarvis_opened_from_hint', page: '/projects' });
    expect(screen.queryByText(/Posso ajudar/)).toBeNull();
  });
});
