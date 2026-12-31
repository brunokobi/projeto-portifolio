import { Box, Button, Flex, Heading, SlideFade, Stack } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { Image } from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useMemo, useCallback, useState, lazy, Suspense } from "react";
import useTypewriter from "../../hooks/useTypewriter";
import profile from "../../assets/img/home-animation-removed.gif";
import { track } from "../../utils/track";

import VideoBackground from "../../components/VideoBackground";
import BigBangLoader from "../../components/BigBangLoader";
import IconsBackground from "../../components/IconsBackground";
import { useIntl } from "react-intl";
import falar from "../../components/TextAudio";
import { datasetValues } from "../../data/datasetNumbers";
import { HOME_INTRO_ID } from "../../components/HomeIntro/content";

// GlobeBackground (ArcGIS SceneView, WebGL 3D) é decorativo e o mais pesado
// de longe do que roda na Home — lazy-load pra não bloquear FCP/LCP do
// conteúdo em texto acima dele. Sem loading fallback (é background, não faz
// sentido mostrar spinner por cima do resto da página só por causa dele).
const GlobeBackground = lazy(() => import("../../components/GlobeBackground"));

// Lazy porque traz o texto de todos os posts do blog junto.
const HomeIntro = lazy(() => import("../../components/HomeIntro"));

const PHRASE_IDS = [
  "frase_1",
  "frase_6",
  "frase_3",
  "frase_7",
  "frase_4",
  "frase_5",
  "frase_8",
  "frase_9",
  "frase_10",
  "frase_2",
];

const cursorBlink = keyframes`
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
`;

const Home = () => {
  const intl = useIntl();

  const phrases = useMemo(() => {
    const values = datasetValues(intl.locale);
    return PHRASE_IDS.map((id) => intl.formatMessage({ id }, values));
  }, [intl]);

  const [phrasesHovered, setPhrasesHovered] = useState(false);
  const { text: typedPhrase, index: phraseIndex } = useTypewriter(phrases, { paused: phrasesHovered });

  const falarBoasVindas = useCallback(() => falar(intl.formatMessage({ id: "ola_mundo" })), [intl]);
  const falarEuSou = useCallback(() => falar(intl.formatMessage({ id: "eu_sou" })), [intl]);
  const falarNome = useCallback(() => falar(intl.formatMessage({ id: "meunome" })), [intl]);
  const falarFraseAtual = useCallback(() => falar(phrases[phraseIndex]), [phrases, phraseIndex]);

  useEffect(() => {
    track({ event: "pageview", page: "/" });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      falar(
        intl.formatMessage({ id: "ola_mundo" }) +
          intl.formatMessage({ id: "eu_sou" }) +
          intl.formatMessage({ id: "meunome" }) +
          ". " +
          phrases[0]
      );
    }, 1000);
    return () => clearTimeout(timer);
  }, [intl, phrases]);

  return (
    <AnimatePresence>
      <VideoBackground />
      <BigBangLoader />
      <Suspense fallback={null}>
        <GlobeBackground />
      </Suspense>
      <IconsBackground />

      <Flex
        minH={{ base: "calc(100vh - 80px)", md: "calc(100vh - 70px)", lg: "calc(100vh - 60px)" }}
        w="100%"
        px="3%"
        direction="column"
        justify="center"
        align="center"
        position="relative"
        as={motion.div}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        pointerEvents="none"
      >
        <Stack
          direction={{ base: "column", sm: "column", md: "row", lg: "row" }}
          spacing={5}
          align="center"
        >
          <Stack
            as={SlideFade}
            in={true}
            offsetX="-50%"
            transition="all 1s"
            position="relative"
            zIndex={10}
          >
            <Image src={profile} w={{ base: 250, md: 300 }} alt="Bruno Kobi" />
          </Stack>

          <Stack spacing={1} position="relative" zIndex={10}>
            <Flex alignItems="flex-end">
              <Heading
                fontSize={{ base: "xl", md: "5xl" }}
                fontWeight={300}
                mb={{ md: -1, lg: -2 }}
                onMouseOver={falarBoasVindas}
                pointerEvents="auto"
                textShadow="0px 0px 10px rgb(0,0,0)"
              >
                {intl.formatMessage({ id: "ola_mundo" })},&nbsp;
              </Heading>
              <Heading
                fontSize={{ base: "md", md: "xl" }}
                fontWeight={300}
                onMouseOver={falarEuSou}
                pointerEvents="auto"
                textShadow="0px 0px 10px rgb(0,0,0)"
              >
                {intl.formatMessage({ id: "eu_sou" })}
              </Heading>
            </Flex>

            <Heading
              display="flex"
              fontSize={{ base: "3xl", sm: "3xl", md: "3xl", lg: "5xl", xl: "6xl" }}
              onMouseOver={falarNome}
              pointerEvents="auto"
              textShadow="0px 0px 10px #42c920"
            >
              {intl.formatMessage({ id: "meunome" })}
            </Heading>

            <Heading
              fontSize={{ base: "md", md: "3xl" }}
              fontWeight={300}
              color="whiteAlpha.600"
              textShadow="0px 0px 10px rgb(0,0,0)"
            >
              {"<dev/>"}
            </Heading>

            <Heading
              fontSize={{ base: "sm", md: "xl" }}
              fontWeight={300}
              onMouseEnter={() => {
                setPhrasesHovered(true);
                falarFraseAtual();
              }}
              onMouseLeave={() => setPhrasesHovered(false)}
              pointerEvents="auto"
              textShadow="0px 0px 10px rgb(0,0,0)"
            >
              {typedPhrase}
              <Box
                as="span"
                display="inline-block"
                w="2px"
                h="1em"
                ml="2px"
                verticalAlign="text-bottom"
                bg="#42c920"
                animation={`${cursorBlink} 1s step-end infinite`}
                aria-hidden="true"
              />
            </Heading>
          </Stack>
        </Stack>
        {/* O globo captura a roda do mouse: sem o botão não dá para chegar ao texto. */}
        <Button
          size="xs"
          variant="unstyled"
          position="absolute"
          left={{ base: 3, md: 4 }}
          bottom={{ base: 4, md: 3 }}
          px={2}
          fontSize="11px"
          fontWeight={400}
          color="whiteAlpha.800"
          bg="blackAlpha.500"
          _hover={{ color: "#42c920" }}
          pointerEvents="auto"
          zIndex={10}
          onClick={() => document.getElementById(HOME_INTRO_ID)?.scrollIntoView({ behavior: "smooth" })}
        >
          {intl.formatMessage({ id: "home_more" })} ↓
        </Button>
      </Flex>

      <Box id={HOME_INTRO_ID} key={HOME_INTRO_ID} position="relative" zIndex={10} minH="100vh">
        <Suspense fallback={null}>
          <HomeIntro />
        </Suspense>
      </Box>
    </AnimatePresence>
  );
};

export default Home;
