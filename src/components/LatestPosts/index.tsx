import { Box, Heading, Link, Stack, Text } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { useIntl } from "react-intl";
import { posts } from "../../pages/DevBlog/posts";
import { latestPosts } from "../../pages/DevBlog/blogIntro";
import { formatPostDate } from "../../pages/DevBlog/formatPostDate";

const GREEN = "#42c920";

const LatestPosts = ({ count = 5 }: { count?: number }) => {
  const intl = useIntl();
  return (
    <Box as="section" w="100%" maxW={{ base: "100%", md: "700px" }} mt={10} px={{ base: 2, md: 0 }}>
      <Heading
        fontSize={{ base: "2xl", lg: "3xl" }}
        textShadow={`0px 0px 10px ${GREEN}`}
        textAlign="center"
        mb={6}
      >
        {intl.formatMessage({ id: "latestPosts" })}
      </Heading>
      <Stack spacing={3}>
        {latestPosts(posts, count).map((post) => (
          <Link
            key={post.slug}
            as={RouterLink}
            to={`/blog/${post.slug}`}
            display="block"
            p={4}
            borderRadius="8px"
            border="1px solid rgba(66,201,32,0.25)"
            bg="rgba(0,20,5,0.4)"
            _hover={{ textDecoration: "none", borderColor: GREEN }}
          >
            <Text fontSize="xs" color="whiteAlpha.500">
              {formatPostDate(post.date)}
            </Text>
            <Text fontWeight="semibold" color={GREEN}>
              {post.title}
            </Text>
          </Link>
        ))}
      </Stack>
      <Text textAlign="center" mt={4}>
        <Link as={RouterLink} to="/blog" color={GREEN}>
          Ver todos os posts →
        </Link>
      </Text>
    </Box>
  );
};

export default LatestPosts;
