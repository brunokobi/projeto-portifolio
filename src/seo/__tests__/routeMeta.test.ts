import { describe, expect, it } from "vitest";
import { ROBOTS_INDEX, ROBOTS_NOINDEX, ROUTE_META, applyRouteMeta } from "../routeMeta";

describe("applyRouteMeta", () => {
  it("troca a meta robots ao navegar entre /news (noindex) e as outras páginas", () => {
    document.head.innerHTML = `<meta name="robots" content="${ROBOTS_INDEX}" />`;
    const robots = () => document.head.querySelector('meta[name="robots"]')!.getAttribute("content");

    applyRouteMeta("/news", ROUTE_META["/news"]);
    expect(robots()).toBe(ROBOTS_NOINDEX);

    applyRouteMeta("/about", ROUTE_META["/about"]);
    expect(robots()).toBe(ROBOTS_INDEX);
  });
});
