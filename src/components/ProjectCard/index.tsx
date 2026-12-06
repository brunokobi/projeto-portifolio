import {
  Badge,
  Button,
  Center,
  Flex,
  Heading,
  Stack,
  Text,
  Image,
  useColorModeValue,
  Box,
  SlideFade,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import { useRef } from "react";
import { useObserver } from "../../pages/About/observers";
import falar from "../TextAudio";

const MotionStack = motion.create(Stack);

const ProjectCard = ({
  link,
  title,
  description,
  tags,
  demo,
  code,
  img,
  i,
}: {
  link?: string;
  title: string;
  description: string;
  tags?: string[];
  demo?: string;
  code?: string;
  img?: string;
  i: number;
}) => {
  const cardRef = useRef(null);

  const { inViewport: cardViewport } = useObserver(cardRef);

  return (
    <Center
      py={6}
      as={SlideFade}
      ref={cardRef}
      {...(i % 2 ? { offsetX: 50 } : { offsetX: -50 })}
      in={cardViewport}
      transition={`all 1s`}
      zIndex={1}
      position="relative"
    >
      <MotionStack
        borderRadius="lg"
        w={{ base: "95vw", sm: "350px", md: "640px" }}
        maxW="640px"
        direction="column"
        bg={useColorModeValue("transparent", "gray.900")}
        boxShadow={"2xl"}
        padding={1}
        spacing={3}
        justify="center"
        textAlign="center"
        border="2px solid transparent"
        initial={{ scale: 0, opacity: 0 }}
        animate={cardViewport ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
        transition={{ duration: 0.6, delay: i * 0.1, ease: "easeOut" }}
        whileHover={{
          scale: 1.05,
          borderColor: "#42c920",
          boxShadow: "0 0 30px rgba(66, 201, 32, 0.8), 0 0 60px rgba(66, 201, 32, 0.4)",
          y: -12,
          transition: { duration: 0.3 },
        }}
      >
        <Heading fontSize={"2xl"} fontFamily={"body"} onMouseOver={() => falar(title)}>
          {title}
        </Heading>

        <Flex flex={1} bg="blue.200">
          {link ? (
            <Box
              as={"iframe"}
              src={link}
              width="100%"
              overflow="hidden"
              h={{ base: "200px", md: "300px" }}
              title={title}
              scrolling="no"
            />
          ) : (
            // <iframe
            //   src={link}
            //   width="100%"
            //   height="300px"
            //   frameborder="0"
            //   scrolling="no"
            //   frameborder="0"
            // />
            <Box w="100%" aspectRatio={16 / 9} bg="blackAlpha.800">
              <Image src={img} alt={title} w="100%" h="100%" objectFit="contain" loading="lazy" />
            </Box>
          )}
        </Flex>

        <Stack flex={1} flexDirection="column" justifyContent="center" alignItems="center">
          <Text
            textAlign={"center"}
            color={useColorModeValue("rgb(196, 196, 196)", "gray.400")}
            px={1}
            fontSize="sm"
            onMouseOver={() => falar(description)}
          >
            {description}
          </Text>
          <Stack align={"center"} justify={"center"} direction={"row"} mt={6} wrap="wrap" gap={2}>
            {tags &&
              tags.map((tag, i) => (
                <Badge
                  key={i}
                  px={2}
                  py={1}
                  bg="transparent"
                  color="rgb(196, 196, 196)"
                  textShadow="0.5px 0.5px #ff0050, -0.5px -0.5px #42c920"
                  fontWeight={"400"}
                  as={motion.div}
                  whileHover={{
                    scale: 1.4,
                  }}
                  whileTap={{
                    scale: 1.4,
                  }}
                >
                  {tag}
                </Badge>
              ))}
          </Stack>

          <Stack
            width={"100%"}
            mt={"2rem"}
            direction={"row"}
            padding={2}
            justifyContent={"center"}
            alignItems={"center"}
          >
            <Button
              p={0}
              flex={1}
              transform="scale(0.8)"
              height="30px"
              fontSize={"sm"}
              rounded={"full"}
              maxW="100px"
              variant="outline"
              bg={"transparent"}
              borderColor="#42c920"
              color={"white"}
              _hover={{
                transform: "scale(1)",
              }}
              boxShadow={
                "0px 1px 25px -5px rgb(66 153 225 / 48%), 0 10px 10px -5px rgb(66 153 225 / 43%)"
              }
              onClick={() => window.open(code, "_blank")}
            >
              GitHub
            </Button>
            <Button
              flex={1}
              height="30px"
              fontSize={"sm"}
              maxW="100px"
              color={"white"}
              rounded={"full"}
              variant="outline"
              bg={"transparent"}
              borderColor="#42c920"
              transform="scale(0.8)"
              p={0}
              boxShadow={
                "0px 1px 25px -5px rgb(66 153 225 / 48%), 0 10px 10px -5px rgb(66 153 225 / 43%)"
              }
              _hover={{
                transform: "scale(1)",
              }}
              onClick={() => demo && window.open(demo, "_blank")}
              isDisabled={!demo}
            >
              Demo
            </Button>
          </Stack>
        </Stack>
      </MotionStack>
    </Center>
  );
};

export default ProjectCard;
