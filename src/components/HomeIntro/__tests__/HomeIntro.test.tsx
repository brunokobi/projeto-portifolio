import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChakraProvider } from "@chakra-ui/react";
import { IntlProvider } from "react-intl";
import { MemoryRouter } from "react-router-dom";
import HomeIntro from "..";
import pt from "../../../i18n/messages/pt.json";

const locales = import.meta.glob<Record<string, string>>("../../../i18n/messages/*.json", {
  eager: true,
  import: "default",
});

describe("HomeIntro", () => {
  it("mostra a apresentação, os projetos com link e os posts", () => {
    render(
      <MemoryRouter>
        <IntlProvider locale="pt" messages={pt}>
          <ChakraProvider>
            <HomeIntro />
          </ChakraProvider>
        </IntlProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(pt.home_title)).toBeInTheDocument();
    expect(screen.getByText(pt.home_p1)).toBeInTheDocument();
    expect(screen.getByText(pt.project14t).closest("a")).toHaveAttribute("href", "/chat");
    expect(screen.getByText(pt.project20t).closest("a")).toHaveAttribute("href", "https://readme.brunokobi.tech");
    expect(screen.getByText(pt.latestPosts)).toBeInTheDocument();
  });

  it("tem os textos nos 9 idiomas", () => {
    expect(Object.keys(locales)).toHaveLength(9);
    for (const messages of Object.values(locales)) {
      for (const id of ["home_more", "home_title", "home_p1", "home_p2", "home_p3", "home_projects", "home_projects_all"]) {
        expect(messages[id]).toBeTruthy();
      }
    }
  });
});
