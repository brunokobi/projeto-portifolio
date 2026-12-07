import {
  Box,
  CloseButton,
  IconButton,
  Drawer,
  DrawerBody,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  useDisclosure,
} from '@chakra-ui/react';
import { keyframes } from '@emotion/react';
import { useCallback, useEffect, useState } from 'react';
import { useIntl } from 'react-intl';
import { useLocation } from 'react-router-dom';
import { ChatWidget } from '../ChatWidget';
import { RobotFace, type FaceReaction } from '../ChatWidget/RobotFace';
import { OPEN_JARVIS_EVENT } from './openJarvisChat';
import { HINT_DELAY_MS, HINT_VISIBLE_MS, canShowHint, hintSeen, markHintSeen } from './hint';
import { isCrawler } from '../../utils/isCrawler';
import { track } from '../../utils/track';

const GREEN = '#42c920';

const wave = keyframes`
  0%, 100% { transform: rotate(0deg); }
  15% { transform: rotate(-14deg); }
  30% { transform: rotate(12deg); }
  45% { transform: rotate(-10deg); }
  60% { transform: rotate(8deg); }
  75% { transform: rotate(-4deg); }
`;

const popIn = keyframes`
  from { opacity: 0; transform: translateY(6px) scale(0.96); }
  to { opacity: 1; transform: none; }
`;

export function ChatButton() {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { pathname } = useLocation();
  const onChatPage = pathname === '/chat';
  const intl = useIntl();
  const [hintVisible, setHintVisible] = useState(false);
  const [reaction, setReaction] = useState<FaceReaction | null>(null);

  useEffect(() => {
    if (!canShowHint({ seen: hintSeen(), onChatPage, chatOpen: isOpen, crawler: isCrawler() })) return;
    const timer = setTimeout(() => {
      markHintSeen();
      setHintVisible(true);
      setReaction({ type: 'wink', id: Date.now() });
      track({ event: 'jarvis_hint_shown', page: pathname });
    }, HINT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [onChatPage, isOpen, pathname]);

  useEffect(() => {
    if (!hintVisible) return;
    const timer = setTimeout(() => setHintVisible(false), HINT_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [hintVisible]);

  useEffect(() => {
    if (!isOpen) return;
    markHintSeen();
    setHintVisible(false);
  }, [isOpen]);

  const openFromHint = useCallback(() => {
    track({ event: 'jarvis_opened_from_hint', page: pathname });
    onOpen();
  }, [onOpen, pathname]);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      event.preventDefault();
      onOpen();
    };
    window.addEventListener(OPEN_JARVIS_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_JARVIS_EVENT, handleOpen);
  }, [onOpen]);

  return (
    <>
      {/* Botão Flutuante */}
      <IconButton
        aria-label="Abrir chat"
        icon={<RobotFace state="idle" size={30} reaction={reaction} />}
        onClick={onOpen}
        display={onChatPage ? 'none' : 'inline-flex'}
        position="fixed"
        bottom={{ base: 'calc(60px + env(safe-area-inset-bottom))', md: '80px' }}
        right={{ base: '12px', md: '20px' }}
        zIndex={100}
        bg={`rgba(66, 201, 32, 0.1)`}
        borderColor={GREEN}
        border="2px solid"
        borderRadius="50%"
        w={{ base: '48px', md: '60px' }}
        h={{ base: '48px', md: '60px' }}
        _hover={{
          bg: `rgba(66, 201, 32, 0.2)`,
          boxShadow: `0 0 20px rgba(66, 201, 32, 0.5)`,
          transform: 'scale(1.1)',
        }}
        _active={{
          transform: 'scale(0.95)',
        }}
        transition="all 0.3s ease"
        title="Abrir o chat com o JARVIS"
        data-waving={hintVisible || undefined}
        sx={hintVisible ? { '@media (prefers-reduced-motion: no-preference)': { animation: `${wave} 1.2s ease-in-out 2` } } : undefined}
      />

      {hintVisible && !onChatPage && (
        <Box
          role="status"
          position="fixed"
          bottom={{ base: 'calc(66px + env(safe-area-inset-bottom))', md: '90px' }}
          right={{ base: '70px', md: '92px' }}
          zIndex={100}
          display="flex"
          alignItems="center"
          gap={1}
          pl={3}
          pr={1}
          py={1}
          bg="rgba(0, 0, 0, 0.9)"
          border="1px solid"
          borderColor={GREEN}
          borderRadius="8px"
          boxShadow="0 0 14px rgba(66, 201, 32, 0.35)"
          sx={{ '@media (prefers-reduced-motion: no-preference)': { animation: `${popIn} 0.25s ease-out` } }}
        >
          <Box
            as="button"
            onClick={openFromHint}
            color={GREEN}
            fontSize="sm"
            fontWeight={600}
            whiteSpace="nowrap"
            _hover={{ textDecoration: 'underline' }}
          >
            {intl.formatMessage({ id: 'jarvis_hint' })}
          </Box>
          <CloseButton size="sm" color="whiteAlpha.700" aria-label={intl.formatMessage({ id: 'jarvis_hint_close' })} onClick={() => setHintVisible(false)} />
        </Box>
      )}

      {/* Modal do Chat */}
      <Drawer isOpen={isOpen} placement="right" onClose={onClose} size="md">
        <DrawerOverlay zIndex={1000001} />
        <DrawerContent
          containerProps={{ zIndex: 1000002 }}
          bg="rgba(0, 0, 0, 0.95)"
          borderLeft={`1px solid rgba(66, 201, 32, 0.2)`}
          backdropFilter="blur(10px)"
        >
          <DrawerCloseButton color={GREEN} top={4} right={4} zIndex={1} />
          <DrawerBody p={2} display="flex" overflow="hidden">
            <ChatWidget />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </>
  );
}
