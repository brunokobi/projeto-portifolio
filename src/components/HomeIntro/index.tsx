import { Box, Flex, Heading, Link, Stack, Text } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { useIntl } from "react-intl";
import LatestPosts from "../LatestPosts";
import { datasetValues } from "../../data/datasetNumbers";
import { HOME_PARAGRAPHS, HOME_PROJECTS } from "./content";

const GREEN = "#42c920";

const HomeIntro = () => {
  const intl = useIntl();
  const values = datasetValues(intl.locale);

  return (
    <Flex direction="column" align="center" px={4} pt={{ base: "120px", md: 12 }} pb={12} bg="rgba(0,0,0,0.82)">
      <Box as="section" w="100%" maxW="700px">
        <Heading as="h2" fontSize={{ base: "2xl", lg: "3xl" }} textShadow={`0px 0px 10px ${GREEN}`} mb={5}>
          {intl.formatMessage({ id: "home_title" })}
        </Heading>
        <Stack spacing={4}>
          {HOME_PARAGRAPHS.map((id) => (
            <Text key={id} lineHeight={1.7}>
              {intl.formatMessage({ id })}
            </Text>
          ))}
        </Stack>
        <Link as={RouterLink} to="/about" color={GREEN} display="inline-block" mt={4}>
          {intl.formatMessage({ id: "sobre_mim" })} →
        </Link>
      </Box>

      <Box as="section" w="100%" maxW="700px" mt={10}>
        <Heading as="h2" fontSize={{ base: "2xl", lg: "3xl" }} textShadow={`0px 0px 10px ${GREEN}`} mb={5}>
          {intl.formatMessage({ id: "home_projects" })}
        </Heading>
        <Stack spacing={4}>
          {HOME_PROJECTS.map(({ id, url }) => {
            const external = url.startsWith("http");
            return (
              <Box key={id} p={4} borderRadius="8px" border="1px solid rgba(66,201,32,0.25)" bg="rgba(0,20,5,0.4)">
                <Heading as="h3" fontSize="lg" mb={2}>
                  <Link
                    {...(external ? { href: url, isExternal: true } : { as: RouterLink, to: url })}
                    color={GREEN}
                  >
                    {intl.formatMessage({ id: `${id}t` }, values)}
                  </Link>
                </Heading>
                <Text fontSize="sm" lineHeight={1.7}>
                  {intl.formatMessage({ id: `${id}d` }, values)}
                </Text>
              </Box>
            );
          })}
        </Stack>
        <Link as={RouterLink} to="/projects" color={GREEN} display="inline-block" mt={4}>
          {intl.formatMessage({ id: "home_projects_all" })} →
        </Link>
      </Box>

      <LatestPosts />
    </Flex>
  );
};

export default HomeIntro;
