export const MESH_FILE_BYTES = 64 * 1024;
export const MESH_VERTEX_LIMIT = 512;
export const MESH_TRIANGLE_LIMIT = 512;
export const WORLD_MESH_TRIANGLE_LIMIT = 4096;

export type ImportedMesh = {
  source: string;
  rights: string;
  positions: number[];
  triangles: number[];
};

export function validMesh(value: unknown): value is ImportedMesh {
  if (!value || typeof value !== "object") return false;
  const { source, rights, positions, triangles } =
    value as Partial<ImportedMesh>;
  return (
    typeof source === "string" &&
    source.length <= 100 &&
    !!source.trim() &&
    !/[\x00-\x1f\x7f/\\]/.test(source) &&
    typeof rights === "string" &&
    rights.length <= 200 &&
    !!rights.trim() &&
    !/[\x00-\x1f\x7f]/.test(rights) &&
    Array.isArray(positions) &&
    positions.length >= 9 &&
    positions.length % 3 === 0 &&
    positions.length <= MESH_VERTEX_LIMIT * 3 &&
    positions.every((n) => Number.isFinite(n) && n >= -0.5 && n <= 0.5) &&
    Array.isArray(triangles) &&
    triangles.length >= 3 &&
    triangles.length % 3 === 0 &&
    triangles.length <= MESH_TRIANGLE_LIMIT * 3 &&
    triangles.every(
      (n, i) =>
        Number.isInteger(n) &&
        n >= 0 &&
        n < positions.length / 3 &&
        (i % 3 !== 2 ||
          (n !== triangles[i - 1] &&
            n !== triangles[i - 2] &&
            triangles[i - 1] !== triangles[i - 2])),
    )
  );
}

// Geometry-only OBJ subset. No materials, textures, paths or executable payloads
// are read. Coordinates are centered and uniformly scaled to a unit box.
export function importObj(
  text: string,
  source: string,
  rights: string,
): ImportedMesh {
  if (new TextEncoder().encode(text).length > MESH_FILE_BYTES)
    throw Error("OBJ exceeds 64 KiB.");
  const positions: number[] = [];
  const triangles: number[] = [];
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const line of text.split(/\r?\n/)) {
    const content = line.split("#", 1)[0].trim();
    if (!content) continue;
    const [kind, ...values] = content.split(/\s+/);
    if (kind === "v" && values.length === 3) {
      if (positions.length >= MESH_VERTEX_LIMIT * 3)
        throw Error("OBJ has more than 512 vertices.");
      const coords = values.map(Number);
      if (coords.some((n) => !Number.isFinite(n) || Math.abs(n) > 1e6))
        throw Error("Invalid OBJ coordinate.");
      coords.forEach((n, i) => {
        min[i] = Math.min(min[i], n);
        max[i] = Math.max(max[i], n);
        positions.push(n);
      });
    } else if (
      kind === "f" &&
      values.length === 3 &&
      values.every((v) => /^[1-9]\d*$/.test(v))
    ) {
      if (triangles.length >= MESH_TRIANGLE_LIMIT * 3)
        throw Error("OBJ has more than 512 triangles.");
      triangles.push(...values.map((v) => Number(v) - 1));
    } else {
      throw Error(
        "Use geometry-only OBJ with vertices and triangular faces (v and f records).",
      );
    }
  }
  const scale = Math.max(...max.map((n, i) => n - min[i]));
  if (!Number.isFinite(scale) || scale <= 0)
    throw Error("OBJ has no usable geometry.");
  const mesh = {
    positions: positions.map((n, i) =>
      Number(((n - (min[i % 3] + max[i % 3]) / 2) / scale).toFixed(6)),
    ),
    triangles,
    source: source.trim(),
    rights: rights.trim(),
  };
  if (!validMesh(mesh))
    throw Error("Invalid mesh or missing source and rights information.");
  // Reject imports that only contain zero-area faces after normalization.
  const hasArea = triangles.some((a, i) => {
    if (i % 3) return false;
    const b = triangles[i + 1] * 3,
      c = triangles[i + 2] * 3;
    const x = a * 3;
    const u = mesh.positions
      .slice(b, b + 3)
      .map((n, j) => n - mesh.positions[x + j]);
    const v = mesh.positions
      .slice(c, c + 3)
      .map((n, j) => n - mesh.positions[x + j]);
    return u.some(
      (n, j) => Math.abs(n * v[(j + 1) % 3] - u[(j + 1) % 3] * v[j]) > 1e-12,
    );
  });
  if (!hasArea) throw Error("OBJ has no usable faces.");
  return mesh;
}
