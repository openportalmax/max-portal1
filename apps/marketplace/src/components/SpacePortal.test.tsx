// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { createProofWorld } from "../../../../max-core/world/proof";
import { discover } from "../space/directory";
import Worlds from "../space/Worlds";
import { spaceSignInReturn } from "../space/paths";

it("suggests public routes without forwarding staff commands or private targets", () => {
  expect(discover("open MAX Games").map((d) => d.path)).toContain(
    "/world/chess",
  );
  expect(discover("create a space").map((d) => d.path)).toEqual([
    "/space/mine",
  ]);
  expect(discover("open governance")).toEqual([]);
  expect(discover("create a sports game")).toEqual([]);
  expect(discover("open chess tournament").map((d) => d.path)).toEqual([
    "/max-chess#tournament",
  ]);
  expect(discover("open marketplace").map((d) => d.path)).toEqual([
    "/#catalog",
  ]);
});

it("only returns from sign-in to an internal saved-space path", () => {
  const path = "/space/mine/" + crypto.randomUUID();
  expect(spaceSignInReturn(path)).toBe(path);
  for (const invalid of [
    "https://example.test" + path,
    "//example.test" + path,
    path + "/../..",
    path + "?returnTo=/portal",
    path + "\n",
    "/space/mine/not-a-space",
  ]) {
    expect(spaceSignInReturn(invalid)).toBeNull();
  }
});

it("resumes saved state, handles a version conflict and clears private content on session expiry", async () => {
  const id = crypto.randomUUID();
  const world = createProofWorld(id, "Private world", "Explorer");
  world.player.position = { x: 4, y: 2 };
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ version: 7, world }))
    .mockResolvedValueOnce(
      Response.json(
        { error: "Space changed. Reload before continuing." },
        { status: 409 },
      ),
    )
    .mockResolvedValueOnce(
      Response.json({ error: "Expired" }, { status: 401 }),
    );
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () =>
      root.render(
        <MemoryRouter initialEntries={["/space/mine/" + id]}>
          <Routes>
            <Route path="/space/mine/:id" element={<Worlds />} />
          </Routes>
        </MemoryRouter>,
      ),
    );
    expect(
      host.querySelector("[role=img]")?.getAttribute("aria-label"),
    ).toContain("4, 2");
    const east = Array.from(host.querySelectorAll("button")).find(
      (b) => b.textContent === "east",
    )!;
    await act(async () => east.click());
    expect(fetch.mock.calls[1][0]).toBe("/api/account/spaces/" + id);
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({
      version: 7,
      action: { type: "move", direction: "east" },
    });
    expect(host.textContent).toContain("Space changed");
    expect(
      host.querySelector("[role=img]")?.getAttribute("aria-label"),
    ).toContain("4, 2");
    await act(async () => east.click());
    expect(host.textContent).toContain("Sign in");
    expect(host.textContent).not.toContain("Private world");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
