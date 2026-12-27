import {
  validMesh,
  WORLD_MESH_TRIANGLE_LIMIT,
  type ImportedMesh,
} from "./virtual-mesh.js";

export const shapes = [
  "block",
  "room",
  "door",
  "tree",
  "orb",
  "pillar",
  "portal",
  "slope",
] as const;
export const WORLD_PART_LIMIT = 512;
// Bound the byte count separately from field lengths (UTF-8 and JSON escaping).
export const WORLD_SAVE_BYTES = 512 * 1024;
export type Part = {
  id: string;
  name: string;
  group: string;
  kind: (typeof shapes)[number] | "mesh";
  mesh?: ImportedMesh;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  turn: number;
  color: string;
  finish: "stone" | "metal" | "glass" | "tiles";
  target: string;
  open: boolean;
};
export type Scene = {
  name: string;
  domain: string;
  institution: string;
  description: string;
  avatar: string;
  tint: string;
  sky: string;
  ground: string;
  light: number;
  archived: boolean;
  viewers: string[];
  parts: Part[];
};
export type Summary = {
  id: string;
  version: number;
  name: string;
  archived: boolean;
  saved: string;
  domain: string;
  institution: string;
  components: number;
  destinations: string[];
};
export type ComponentAsset = {
  id: string;
  version: number;
  world: string;
  worldVersion: number;
  part: Part;
};
export type WorldCheckpoint = {
  recoveryViewers: string[];
  id: string;
  token: string;
  version: number;
  currentVersion: number;
  updated: string;
  scene: Scene;
};
export type WorldCheckpointSummary = Omit<
  WorldCheckpoint,
  "scene" | "recoveryViewers"
> & {
  name: string;
};
export const uuid = (s: unknown): s is string =>
  typeof s === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
    s,
  );
const label = (s: unknown) =>
  typeof s === "string" &&
  s.length <= 100 &&
  !!s.trim() &&
  !/[\x00-\x1f]/.test(s);
const colour = (s: unknown) =>
  typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);
const between = (n: number, a: number, b: number) =>
  Number.isFinite(n) && a <= n && n <= b;
export function valid(s: Scene): boolean {
  return (
    !!s &&
    [s.name, s.domain, s.institution, s.avatar].every(label) &&
    typeof s.description === "string" &&
    s.description.length <= 500 &&
    [s.tint, s.sky, s.ground].every(colour) &&
    between(s.light, 0.2, 5) &&
    typeof s.archived === "boolean" &&
    Array.isArray(s.viewers) &&
    s.viewers.length <= 10 &&
    s.viewers.every(label) &&
    Array.isArray(s.parts) &&
    s.parts.length <= WORLD_PART_LIMIT &&
    s.parts.every(
      (p) =>
        p &&
        uuid(p.id) &&
        label(p.name) &&
        label(p.group) &&
        (p.kind === "mesh"
          ? validMesh(p.mesh)
          : shapes.includes(p.kind) && p.mesh === undefined) &&
        [p.x, p.y, p.z, p.turn].every((n) => between(n, -360, 360)) &&
        [p.width, p.height, p.depth].every((n) => between(n, 0.1, 100)) &&
        colour(p.color) &&
        ["stone", "metal", "glass", "tiles"].includes(p.finish) &&
        typeof p.open === "boolean" &&
        (p.target === "" || uuid(p.target)),
    ) &&
    new Set(s.parts.map((p) => p.id)).size === s.parts.length &&
    s.parts.reduce((n, p) => n + (p.mesh?.triangles.length ?? 0) / 3, 0) <=
      WORLD_MESH_TRIANGLE_LIMIT
  );
}
