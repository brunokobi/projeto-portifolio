import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChakraProvider } from '@chakra-ui/react';
import { MemoryRouter } from 'react-router-dom';
import { ChatButton } from '..';

vi.mock('../../ChatWidget', () => ({ ChatWidget: () => null }));

const renderAt = (path: string) =>
  render(
    <ChakraProvider>
      <MemoryRouter initialEntries={[path]}>
        <ChatButton />
      </MemoryRouter>
    </ChakraProvider>
  );

describe('ChatButton', () => {
  it('mostra o rosto do JARVIS no botão flutuante', () => {
    renderAt('/');
    const button = screen.getByRole('button', { name: 'Abrir chat' });
    expect(button.querySelector('canvas[data-state="idle"]')).not.toBeNull();
    expect(button.querySelector('img')).toBeNull();
  });
});
