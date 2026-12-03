import { Box, Heading, Link, Stack, Text } from "@chakra-ui/react";
import { Fragment } from "react";
import { PRIVACIDADE, PRIVACIDADE_ATUALIZADA } from "../../data/privacidade";

const GREEN = "#42c920";
const TOKEN = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)|\*\*(.+?)\*\*/g;

function Inline({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const start = m.index ?? 0;
    parts.push(text.slice(last, start));
    const [, linkText, href, bold] = m;
    parts.push(
      linkText !== undefined ? (
        <Link key={start} href={href} color={GREEN} isExternal textDecoration="underline">
          {linkText}
        </Link>
      ) : (
        <Text as="strong" key={start} color="whiteAlpha.900">
          {bold}
        </Text>
      )
    );
    last = start + m[0].length;
  }
  parts.push(text.slice(last));
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>{p}</Fragment>
      ))}
    </>
  );
}

const Privacidade = () => {
  const [ano, mes, dia] = PRIVACIDADE_ATUALIZADA.split("-");
  return (
    <Box h="90dvh" overflowY="auto" px={{ base: 4, md: 8 }} py={{ base: 8, md: 12 }}>
      <Stack as="article" maxW="760px" mx="auto" spacing={6} lineHeight="tall">
        <Box>
          <Heading as="h1" size="xl" color={GREEN}>
            Política de privacidade
          </Heading>
          <Text fontSize="sm" color="whiteAlpha.600" mt={2}>
            Última atualização: {dia}/{mes}/{ano}
          </Text>
        </Box>
        {PRIVACIDADE.map((s) => (
          <Stack as="section" key={s.titulo} spacing={3}>
            <Heading as="h2" size="md" color={GREEN}>
              {s.titulo}
            </Heading>
            {s.paragrafos.map((p) => (
              <Text key={p.slice(0, 40)}>
                <Inline text={p} />
              </Text>
            ))}
          </Stack>
        ))}
      </Stack>
    </Box>
  );
};

export default Privacidade;
