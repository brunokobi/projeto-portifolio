import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChakraProvider } from "@chakra-ui/react";
import InfraStatusLine from "..";
import { describeSummary } from "../summary";

const renderLine = () =>
  render(
    <ChakraProvider>
      <InfraStatusLine />
    </ChakraProvider>
  );

describe("InfraStatusLine", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("mostra quantos serviços estão online e leva para a página de status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ total: 31, online: 29, down: 0, pending: 2 })))
    );
    renderLine();
    expect(await screen.findByText("Infra própria no ar · 29 de 31 serviços online")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "https://status.brunokobi.tech");
  });

  it("sem resposta da function, continua como link sem inventar números", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 502 })));
    renderLine();
    expect(await screen.findByText("Infra própria em produção")).toBeInTheDocument();
    expect(screen.queryByText(/serviços online/)).toBeNull();
  });

  it("destaca serviços fora do ar", () => {
    expect(describeSummary({ total: 31, online: 30, down: 1, pending: 0 }).text).toBe(
      "Infra própria · 1 serviço fora do ar"
    );
    expect(describeSummary({ total: 31, online: 28, down: 3, pending: 0 }).text).toBe(
      "Infra própria · 3 serviços fora do ar"
    );
    expect(describeSummary({ total: 31, online: 29, down: 0, pending: 2 }).short).toBe("Infra no ar · 29/31 online");
  });
});
