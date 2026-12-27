// @vitest-environment jsdom
import { expect, it, vi } from "vitest";

it("renders a catalogue preview without a price or purchase control for a signed-in buyer", async () => {
  const item = {
    id: "commercial-catalogue-max-geos", slug: "commercial-catalogue-max-geos",
    title: "MAX-GEOS Intelligence", summary: "Candidate, not yet qualified.",
    type: "app", creatorName: "MAX-COMMERCE", creatorSlug: "commercial-catalogue",
    previewOnly: true, priceMinor: 0, currency: "USD", reviews: [],
  };
  window.history.replaceState({}, "", `/product/${item.slug}`);
  document.body.innerHTML = '<div id="root"></div>';
  vi.stubGlobal("fetch", async (input: string) => {
    const path = new URL(input, window.location.origin).pathname;
    if (path === `/api/products/${item.slug}`) return Response.json(item);
    if (path === "/api/account") return Response.json({ id: "buyer", name: "Fixture buyer" });
    return Response.json([], { status: 200 });
  });
  try {
    await import("../main");
    await vi.waitFor(() => {
      expect(document.querySelector("h1")?.textContent).toBe(item.title);
      expect(document.querySelector("h2")?.textContent).toBe("Preview only");
      expect(document.body.textContent).toContain("this item cannot be purchased");
    });
    expect(document.body.textContent).not.toMatch(/Catalog price:|Sign in to purchase|Review offer|Add to cart/);
  } finally {
    vi.unstubAllGlobals();
  }
});
