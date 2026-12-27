import { useRef, useState } from "react";
import {
  importObj,
  MESH_FILE_BYTES,
  WORLD_MESH_TRIANGLE_LIMIT,
} from "../../../../src/virtual-mesh";
import { type Part } from "../../../../src/virtual";
import { part } from "./templates";

export default function MeshImport({
  disabled,
  triangles,
  insert,
  run,
}: {
  disabled: boolean;
  triangles: number;
  insert: (p: Part) => void;
  run: (job: () => Promise<void>) => Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [rights, setRights] = useState("");
  const [file, setFile] = useState<File>();
  async function load() {
    if (disabled || !file) return;
    await run(async () => {
      if (!/\.obj$/i.test(file.name) || file.size > MESH_FILE_BYTES)
        throw Error("Choose a geometry-only OBJ file up to 64 KiB.");
      const mesh = importObj(await file.text(), file.name, rights);
      if (triangles + mesh.triangles.length / 3 > WORLD_MESH_TRIANGLE_LIMIT)
        throw Error(
          "This import exceeds the world's 4,096 imported triangle limit.",
        );
      insert({
        ...part("block"),
        kind: "mesh",
        name: file.name.slice(0, -4).trim() || "Imported object",
        width: 4,
        height: 4,
        depth: 4,
        mesh,
      });
      if (input.current) input.current.value = "";
      setFile(undefined);
      setRights("");
    });
  }
  return (
    <details>
      <summary>Import 3D geometry</summary>
      <p>
        Choose a local OBJ with vertices and triangular faces. It will use the
        world's material palette. Record the source rights before importing.
      </p>
      <label>
        OBJ file
        <input
          ref={input}
          disabled={disabled}
          type="file"
          accept=".obj"
          onChange={(event) => setFile(event.target.files?.[0])}
        />
      </label>
      <label>
        Rights or license reference
        <input
          disabled={disabled}
          maxLength={200}
          value={rights}
          onChange={(event) => setRights(event.target.value)}
        />
      </label>
      <button
        disabled={disabled || !file || !rights.trim()}
        onClick={() => void load()}
      >
        Place imported mesh
      </button>
    </details>
  );
}
