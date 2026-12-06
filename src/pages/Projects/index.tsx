import { Box, Flex, Link, Icon } from "@chakra-ui/react";
import ProjectCard from "../../components/ProjectCard";
import InfraStatusLine from "../../components/InfraStatusLine";
import { useIntl } from "react-intl";

import { BsChevronDoubleUp } from "react-icons/bs";
import AnimatedStars from "../../components/AnimatedStars";
import { useEffect, useRef, useMemo } from "react";
import { track } from "../../utils/track";
import { datasetValues } from "../../data/datasetNumbers";
import { motion, AnimatePresence } from "framer-motion";

import placas from "../../assets/img/placas.webp";
import bio from "../../assets/img/bio.webp";
import guia from "../../assets/img/guia.webp";
import etica from "../../assets/img/etica.webp";
import mestrado from "../../assets/img/mestrado.webp";
import face from "../../assets/img/face.webp";
import portifolio from "../../assets/img/portifolio.webp";
import portifolio3d from "../../assets/img/3dgame.webp";
import bpfcheck from "../../assets/img/bpfcheck.webp";
import arkon from "../../assets/img/arkon.webp";
import loteria from "../../assets/img/loteria.webp";
import jarvisChat from "../../assets/img/jarvis-chat.webp";
import frota from "../../assets/img/frota.webp";
import grandeVitoria from "../../assets/img/grande-vitoria-dashboard.webp";
import tabelaAcfdv from "../../assets/img/tabela-acfdv.webp";
import letrinhasMagicas from "../../assets/img/letrinhas-magicas.webp";
import copaAspirador from "../../assets/img/copa-aspirador.webp";
import readmeStudio from "../../assets/img/readme-studio.webp";

const Projects = () => {
  const constraintsRef = useRef(null);
  const intl = useIntl();

  useEffect(() => { track({ event: "pageview", page: "/projects" }); }, []);

  // Memoriza a lista para não ser recriada a cada renderização
  const projects = useMemo(
    () => [
      {
        title: intl.formatMessage({ id: "project20t" }),
        link: "",
        img: readmeStudio,
        demo: "https://readme.brunokobi.tech",
        description: intl.formatMessage({ id: "project20d" }),
        tags: ["#FASTAPI", "#PYTHON", "#REACT 19", "#SVG", "#GITHUB GRAPHQL", "#GITHUB ACTIONS", "#DOCKER"],
        code: "https://github.com/brunokobi/git-readme-studio",
      },
      {
        title: intl.formatMessage({ id: "project16t" }, datasetValues(intl.locale)),
        link: "",
        img: grandeVitoria,
        demo: "https://empresas.brunokobi.tech",
        description: intl.formatMessage({ id: "project16d" }, datasetValues(intl.locale)),
        tags: [
          "#FASTAPI",
          "#SQLITE",
          "#MAPLIBRE GL",
          "#MCP",
          "#XGBOOST",
          "#NEO4J",
          "#OPEN DATA",
          "#DUE DILIGENCE",
        ],
        code: "https://github.com/brunokobi/projeto_grande_vitoria_empresas",
      },
      {
        title: intl.formatMessage({ id: "project14t" }),
        link: "",
        img: jarvisChat,
        demo: "https://brunokobi.tech/chat",
        description: intl.formatMessage({ id: "project14d" }),
        tags: [
          "#N8N",
          "#OPENROUTER",
          "#WHISPER",
          "#PIPER TTS",
          "#WEB AUDIO API",
          "#CANVAS",
          "#PROMPT ENGINEERING",
          "#SELF-HOSTED",
        ],
        code: "https://github.com/brunokobi/projeto-portifolio/tree/main/src/components/ChatWidget",
      },
      {
        title: intl.formatMessage({ id: "project19t" }),
        link: "",
        img: copaAspirador,
        demo: "https://copaaspirador.brunokobi.tech",
        description: intl.formatMessage({ id: "project19d" }),
        tags: ["#PYTHON", "#PYGAME", "#WEBASSEMBLY", "#PYGBAG", "#PIXEL ART", "#GAME"],
        code: "https://github.com/brunokobi/soccerrobo",
      },
      {
        title: intl.formatMessage({ id: "project17t" }),
        link: "",
        img: tabelaAcfdv,
        demo: "https://tabelaacfdv.netlify.app",
        description: intl.formatMessage({ id: "project17d" }),
        tags: ["#REACT 19", "#TYPESCRIPT", "#VITE", "#TAILWIND CSS", "#ZUSTAND", "#LOCALSTORAGE"],
        code: "https://github.com/brunokobi/tabela_acfdv",
      },
      {
        title: intl.formatMessage({ id: "project18t" }),
        link: "",
        img: letrinhasMagicas,
        demo: "https://benjamimteclado.netlify.app",
        description: intl.formatMessage({ id: "project18d" }),
        tags: ["#VANILLA TYPESCRIPT", "#VITE", "#WEB SPEECH API", "#NETLIFY", "#UI/UX INFANTIL"],
        code: "https://github.com/brunokobi/benjamimteclado",
      },
      {
        title: intl.formatMessage({ id: "project15t" }),
        link: "",
        img: frota,
        demo: "https://frotarealtime.netlify.app/",
        description: intl.formatMessage({ id: "project15d" }),
        tags: [
          "#JAVASCRIPT",
          "#MAPLIBRE GL",
          "#WEBGL",
          "#NODE.JS",
          "#NETLIFY FUNCTIONS",
          "#WEBGIS",
          "#PERFORMANCE",
        ],
        code: "https://github.com/brunokobi/frotarealtime",
      },
      {
        title: intl.formatMessage({ id: "project11t" }),
        link: "",
        img: arkon,
        demo: "https://arkonkobi.netlify.app",
        description: intl.formatMessage({ id: "project11d" }),
        tags: ["#REACT", "#PHASER 4", "#SUPABASE", "#MULTIPLAYER", "#GAME"],
        code: "https://github.com/brunokobi/arkon-game",
      },
      {
        title: intl.formatMessage({ id: "project13t" }),
        link: "",
        img: loteria,
        demo: "https://loteriabruno.netlify.app/",
        description: intl.formatMessage({ id: "project13d" }),
        tags: ["#PYTHON", "#MACHINE LEARNING", "#GRADIENT BOOSTING", "#IA", "#SCIKIT-LEARN"],
        code: "https://github.com/brunokobi/Loteria_Mega",
      },
      {
        title: intl.formatMessage({ id: "project12t" }),
        link: "",
        img: bpfcheck,
        demo: "https://bpfcheck.netlify.app/",
        description: intl.formatMessage({ id: "project12d" }),
        tags: ["#REACT", "#TYPESCRIPT", "#PWA", "#OFFLINE-FIRST", "#INDEXEDDB", "#FASTAPI", "#POSTGRESQL", "#N8N"],
        code: "https://github.com/brunokobi/bpfcheck",
      },
      {
        title: intl.formatMessage({ id: "project10t" }),
        link: "",
        img: portifolio3d,
        demo: "https://brunokobi3d.netlify.app",
        description: intl.formatMessage({ id: "project10d" }),
        tags: ["#REACT", "#THREE.JS", "#REACT THREE FIBER", "#3D", "#GAME"],
        code: "https://github.com/brunokobi/brunokobigame",
      },
      {
        title: intl.formatMessage({ id: "project1t" }),
        link: "https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:6772979792737296384?compact=1",
        demo: "https://presencenowreconhecimento.netlify.app/",
        description: intl.formatMessage({ id: "project1d" }),
        tags: ["#REACT", "#NODE", "#FACEAPI.JS", "#RECONHECIMENTO FACIAL"],
        code: "https://github.com/brunokobi/tccreconhecimento",
      },

      {
        title: intl.formatMessage({ id: "project9t" }),
        link: "",
        img: portifolio,
        demo: "https://brunokobi.tech",
        description: intl.formatMessage({ id: "project9d" }),
        tags: [
          "#REACT 18",
          "#VITE 5",
          "#TYPESCRIPT STRICT",
          "#CHAKRA UI",
          "#FRAMER MOTION",
          "#SUPABASE",
          "#N8N",
          "#OPENROUTER",
          "#ARCGIS",
          "#NETLIFY FUNCTIONS",
          "#ESLINT 9",
          "#VITEST",
          "#PLAYWRIGHT",
          "#MULTILINGUAGEM",
          "#SERVERLESS",
        ],
        code: "https://github.com/brunokobi/projeto-portifolio",
      },

      {
        title: intl.formatMessage({ id: "project2t" }),
        link: "",
        img: guia,
        demo: "https://www.youtube.com/embed/8VxPXpS-qHg",
        description: intl.formatMessage({ id: "project2d" }),
        tags: ["#REACT NATIVE", "#EXPO", "#ANDROID", "#NUTRIÇÃO"],
        code: "https://play.google.com/store/apps/details?id=com.guiaalimentar.guiaalimentarbr",
      },

      {
        title: intl.formatMessage({ id: "project3t" }),
        link: "",
        img: etica,
        demo: "https://www.youtube.com/watch?v=euJuoEGtpnU&ab_channel=BrunoKobi",
        description: intl.formatMessage({ id: "project3d" }),
        tags: ["#JAVA", "#ANDROID", "#ÉTICA"],
        code: "https://github.com/brunokobi/QuizdaEtica",
      },

      {
        title: intl.formatMessage({ id: "project8t" }),
        link: "",
        img: face,
        demo: "https://testerfbrunokobi.netlify.app/",
        description: intl.formatMessage({ id: "project8d" }),
        tags: ["#HTML", "#CSS", "#JAVASCRIPT", "#FACEAPI.JS", "#RECONHECIMENTO FACIAL"],
        code: "https://github.com/brunokobi/TesteFaceApiJS",
      },

      {
        title: intl.formatMessage({ id: "project4t" }),
        link: "",
        img: placas,
        demo: "https://jogodasplacas.netlify.app/",
        description: intl.formatMessage({ id: "project4d" }),
        tags: ["#HTML5", "#CSS3", "#JAVASCRIPT"],
        code: "https://github.com/brunokobi/JogoMemoriaPlacas",
      },

      {
        title: intl.formatMessage({ id: "project5t" }),
        link: "",
        img: bio,
        demo: "https://biomedicina.netlify.app/",
        description: intl.formatMessage({ id: "project5d" }),
        tags: ["#REACT"],
        code: "https://github.com/brunokobi/biomedicina",
      },

      {
        title: intl.formatMessage({ id: "project6t" }),
        link: "",
        img: mestrado,
        demo: "https://humane-neon-20a.notion.site/Mestrado-Computa-o-Aplicada-IFES-64a075f439f740c4be96345c615f97c9",
        description: intl.formatMessage({ id: "project6d" }),
        tags: ["#PYTHON", "#MACHINE LEARNING", "#ARTIFICIAL INTELLIGENCE"],
        code: "https://github.com/brunokobi",
      },

      {
        title: intl.formatMessage({ id: "project7t" }),
        link: "https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:6961453558051291136?compact=1",
        demo: "",
        description: intl.formatMessage({ id: "project7d" }),
        tags: ["#PYTHON", "#MACHINE LEARNING", "#ARTIFICIAL INTELLIGENCE"],
        code: "https://github.com/brunokobi",
      },
    ],
    [intl]
  );

  return (
    <AnimatePresence>
      <Box
        as={motion.div}
        ref={constraintsRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Substituído Box por Flex para que direction e align funcionem */}
        <Flex
          h="100dvh"
          overflowY="auto"
          w="100%"
          overflowX="hidden"
          direction="column"
          align="center"
          position="relative"
          gap={5}
          pt={8}
          pb={24}
          scrollBehavior="smooth"
          as={motion.div}
          css={{
            "&::-webkit-scrollbar": {
              width: "5px",
              height: "10px",
            },
            "&::-webkit-scrollbar-track": {
              width: "6px",
            },
            "&::-webkit-scrollbar-thumb": {
              background: "rgb(196, 196, 196)",
              borderRadius: "24px",
            },
          }}
        >
          <Flex
            position="relative"
            id="top"
            direction="column"
            wrap="wrap"
            px={{ base: 2, md: 6 }}
            justify="center"
            alignItems="center"
            w="100%"
            maxW={{ base: "100%", md: "700px" }}
            gap={{ base: 4, md: 8 }}
          >
            <InfraStatusLine />
            {projects.map((project, i) => (
              <ProjectCard key={i} i={i} {...project} />
            ))}
          </Flex>
          <Box
            position="relative"
            as={motion.div}
            whileHover={{ scale: 1.5 }}
            whileTap={{
              scale: 0.8,
              borderRadius: "100%",
            }}
          >
            <Link href="#top">
              <Icon as={BsChevronDoubleUp} fontSize={24} my={1} color="#42c920" />
            </Link>
          </Box>
          <AnimatedStars />
        </Flex>
      </Box>
    </AnimatePresence>
  );
};

export default Projects;
