// Linha de status da infra própria no topo de /projects. Os números vêm da página
// pública do Uptime Kuma (status.brunokobi.tech), resumidos pela function infra-status.
import { useEffect, useState } from "react";
import { Box, HStack, Link, Text } from "@chakra-ui/react";
import { describeSummary, isSummary, type InfraSummary } from "./summary";

const STATUS_URL = "/.netlify/functions/infra-status";
const STATUS_PAGE = "https://status.brunokobi.tech";
const REFRESH_MS = 60_000;

const InfraStatusLine = () => {
  const [summary, setSummary] = useState<InfraSummary | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch(STATUS_URL)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => alive && setSummary(isSummary(data) ? data : null))
        .catch(() => alive && setSummary(null));
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const { color, text, short } = describeSummary(summary);

  return (
    <Link
      href={STATUS_PAGE}
      isExternal
      aria-label={`${text}. Abrir a página de status`}
      _hover={{ textDecoration: "none", borderColor: "rgba(66,201,32,.6)" }}
      display="inline-flex"
      maxW="100%"
      px={4}
      py={2}
      minH="44px"
      alignItems="center"
      borderRadius="full"
      border="1px solid"
      borderColor="whiteAlpha.200"
      bg="blackAlpha.600"
    >
      <style>{`@keyframes infraStatusPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
      <HStack spacing={2} minW={0}>
        <Box
          w="8px"
          h="8px"
          flexShrink={0}
          borderRadius="full"
          bg={color}
          boxShadow={summary ? `0 0 8px ${color}` : undefined}
          animation={summary ? "infraStatusPulse 2s ease-in-out infinite" : undefined}
        />
        <Text fontSize="sm" color="whiteAlpha.800" noOfLines={1} display={{ base: "none", md: "block" }}>
          {text}
        </Text>
        <Text fontSize="sm" color="whiteAlpha.800" noOfLines={1} display={{ base: "block", md: "none" }} aria-hidden="true">
          {short}
        </Text>
        <Text fontSize="sm" color="#42c920" flexShrink={0}>
          <Box as="span" display={{ base: "none", md: "inline" }}>
            ver status{" "}
          </Box>
          ↗
        </Text>
      </HStack>
    </Link>
  );
};

export default InfraStatusLine;
