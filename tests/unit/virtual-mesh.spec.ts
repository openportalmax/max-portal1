import { expect, it } from "vitest";
import { importObj, validMesh } from "../../src/virtual-mesh";

const tetrahedron = `# geometry only
v 10 0 0
v 20 0 0
v 10 10 0
v 10 0 10
f 1 3 2
f 1 2 4
f 2 3 4
f 3 1 4`;

it("imports triangles with uniform scaling and preserves the supplied provenance", () => {
  const mesh = importObj(tetrahedron, "pavilion.obj", "Design record A19");
  expect(mesh).toEqual({
    positions: [
      -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, -0.5, 0.5,
    ],
    triangles: [0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3],
    source: "pavilion.obj",
    rights: "Design record A19",
  });
  expect(validMesh({ ...mesh, triangles: [0, 1, 4] })).toBe(false);
});

it("rejects external dependencies, invalid geometry, oversized inputs and missing rights", () => {
  for (const raw of [
    tetrahedron + "\nmtllib external.mtl",
    tetrahedron.replace("f 1 3 2", "f 1 3 99"),
    "v 0 0 0\nv 1 0 0\nv 2 0 0\nf 1 2 3",
    tetrahedron + "\n#" + "x".repeat(65_536),
  ])
    expect(() => importObj(raw, "test.obj", "fixture")).toThrow();
  expect(() => importObj(tetrahedron, "test.obj", " ")).toThrow();
});
