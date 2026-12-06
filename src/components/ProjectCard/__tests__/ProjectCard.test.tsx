import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChakraProvider } from "@chakra-ui/react";
import ProjectCard from "..";

vi.mock("../../TextAudio", () => ({ default: vi.fn() }));
vi.mock("react-in-viewport", () => ({ useInViewport: () => ({ inViewport: true }) }));

describe("ProjectCard", () => {
  it("mostra o print inteiro numa moldura 16:9, sem esticar nem cortar", () => {
    render(
      <ChakraProvider>
        <ProjectCard i={0} title="Projeto X" description="Descrição" img="/x.webp" />
      </ChakraProvider>
    );
    const img = screen.getByAltText("Projeto X");
    expect(getComputedStyle(img).objectFit).toBe("contain");
    expect(getComputedStyle(img.parentElement!).aspectRatio).toMatch(/^1\.77/);
  });
});
