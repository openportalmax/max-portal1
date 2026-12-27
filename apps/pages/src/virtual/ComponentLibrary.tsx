import { useState } from "react";
import {
  WORLD_PART_LIMIT,
  type ComponentAsset,
  type Part,
  type Summary,
} from "../../../../src/virtual";
import { api } from "../api/client";

const endpoint = "/api/virtual?library=components";

export default function ComponentLibrary({
  source,
  selected,
  count,
  worlds,
  insert,
  run,
}: {
  source?: { id: string; version: number };
  selected: string;
  count: number;
  worlds: Summary[];
  insert: (part: Part) => void;
  run: (job: () => Promise<void>) => Promise<void>;
}) {
  const [assets, setAssets] = useState<ComponentAsset[]>([]);
  const [chosen, choose] = useState("");
  const [loaded, setLoaded] = useState(false);
  const asset = assets.find(({ id, version }) => chosen === id + "/" + version);
  async function load() {
    setAssets((await api<{ assets: ComponentAsset[] }>(endpoint)).assets);
    setLoaded(true);
  }
  function record(previous?: ComponentAsset) {
    if (!source || !selected) return;
    const id = previous?.id ?? crypto.randomUUID();
    const version = previous?.version ?? 0;
    void run(async () => {
      const receipt = await api<{ version: number }>(endpoint, {
        method: "POST",
        body: JSON.stringify({
          id,
          version,
          world: source.id,
          worldVersion: source.version,
          part: selected,
        }),
      });
      await load();
      choose(id + "/" + receipt.version);
    });
  }
  return (
    <details>
      <summary>Private component library</summary>
      <p>
        Reuse objects from saved world revisions. Placed copies can be edited
        independently.
      </p>
      <button onClick={() => void run(load)}>
        {loaded ? "Refresh library" : "Load library"}
      </button>
      {loaded && (
        <>
          <label>
            Asset revision
            <select value={chosen} onChange={(e) => choose(e.target.value)}>
              <option value="">Select an asset</option>
              {assets.map(({ id, version, part, world }) => (
                <option key={id + "/" + version} value={id + "/" + version}>
                  {part.name} ·{" "}
                  {worlds.find((w) => w.id === world)?.name ?? "Saved world"} ·{" "}
                  {id.slice(0, 8)} / v{version}
                </option>
              ))}
            </select>
          </label>
          {asset && (
            <>
              <p>
                Source:{" "}
                {worlds.find((w) => w.id === asset.world)?.name ??
                  "Saved world"}{" "}
                · world revision {asset.worldVersion}
              </p>
              <button
                disabled={count >= WORLD_PART_LIMIT}
                onClick={() =>
                  insert({
                    ...asset.part,
                    id: crypto.randomUUID(),
                    x: 0,
                    y: 0,
                    z: 0,
                  })
                }
              >
                Place copy
              </button>
              <button
                disabled={
                  !source ||
                  !selected ||
                  asset.version >= 20 ||
                  assets.some(
                    (a) => a.id === asset.id && a.version > asset.version,
                  )
                }
                onClick={() => record(asset)}
              >
                Record selected object as next revision
              </button>
            </>
          )}
          <button disabled={!source || !selected} onClick={() => record()}>
            Save selected object as new asset
          </button>
          {(!source || !selected) && (
            <p>Save the world and select an object to record it as an asset.</p>
          )}
        </>
      )}
    </details>
  );
}
