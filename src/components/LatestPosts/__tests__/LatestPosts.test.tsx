import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChakraProvider } from "@chakra-ui/react";
import { IntlProvider } from "react-intl";
import { MemoryRouter } from "react-router-dom";
import LatestPosts from "..";
import { posts } from "../../../pages/DevBlog/posts";
import { latestPosts } from "../../../pages/DevBlog/blogIntro";

describe("LatestPosts", () => {
  it("lista os posts mais recentes primeiro, com link para cada um e para o blog", () => {
    render(
      <MemoryRouter>
        <IntlProvider locale="pt" messages={{ latestPosts: "Últimos posts do blog" }}>
          <ChakraProvider>
            <LatestPosts count={3} />
          </ChakraProvider>
        </IntlProvider>
      </MemoryRouter>
    );
    expect(screen.getByText("Últimos posts do blog")).toBeInTheDocument();
    const expected = latestPosts(posts, 3);
    for (const post of expected) {
      expect(screen.getByText(post.title).closest("a")).toHaveAttribute("href", `/blog/${post.slug}`);
    }
    expect(screen.getByText("Ver todos os posts →")).toHaveAttribute("href", "/blog");
  });

  it("ordena por data sem alterar o array original", () => {
    const sample = [posts[2], posts[0], posts[1]];
    const copy = [...sample];
    const sorted = latestPosts(sample, 3).map((p) => p.date);
    expect(sorted).toEqual([...sorted].sort().reverse());
    expect(sample).toEqual(copy);
  });
});
