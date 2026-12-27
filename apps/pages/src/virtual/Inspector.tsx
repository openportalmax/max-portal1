import {
  shapes,
  WORLD_PART_LIMIT,
  type Part,
  type Scene,
  type Summary,
} from "../../../../src/virtual";
import { part } from "./templates";
export default function Inspector({
  scene,
  change,
  selected,
  select,
  worlds,
  eligible,
}: {
  scene: Scene;
  change: (s: Scene) => void;
  selected: string;
  select: (s: string) => void;
  worlds: Summary[];
  eligible: string[];
}) {
  const p = scene.parts.find((o) => o.id === selected);
  const patch = (data: Partial<Scene>) => change({ ...scene, ...data });
  function edit(data: Partial<Part>) {
    patch({
      parts: scene.parts.map((o) =>
        o.id === selected ? { ...o, ...data } : o,
      ),
    });
  }
  function add(item: Part) {
    patch({ parts: [...scene.parts, item] });
    select(item.id);
  }
  return (
    <>
      <details open>
        <summary>
          Components · {scene.parts.length}/{WORLD_PART_LIMIT}
        </summary>
        <div className="mv-row">
          {shapes.map((k) => (
            <button
              key={k}
              disabled={scene.parts.length >= WORLD_PART_LIMIT}
              onClick={() => add(part(k))}
            >
              + {k}
            </button>
          ))}
        </div>
        <label>
          Hierarchy
          <select value={selected} onChange={(e) => select(e.target.value)}>
            <option value="">Scene</option>
            {Array.from(new Set(scene.parts.map((o) => o.group))).map(
              (group) => (
                <optgroup key={group} label={group}>
                  {scene.parts
                    .filter((o) => o.group === group)
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                </optgroup>
              ),
            )}
          </select>
        </label>
        {p && (
          <>
            {p.mesh && (
              <p>
                Imported from {p.mesh.source} · Rights reference:{" "}
                {p.mesh.rights}
              </p>
            )}
            {(["name", "group", "color"] as const).map((k) => (
              <label key={k}>
                {k}
                <input
                  maxLength={100}
                  type={k === "color" ? "color" : "text"}
                  value={p[k]}
                  onChange={(e) => edit({ [k]: e.target.value })}
                />
              </label>
            ))}
            <label>
              Material
              <select
                value={p.finish}
                onChange={(e) =>
                  edit({ finish: e.target.value as Part["finish"] })
                }
              >
                {["stone", "tiles", "glass", "metal"].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            {(["x", "y", "z", "width", "height", "depth", "turn"] as const).map(
              (k) => (
                <label key={k}>
                  {k}
                  <input
                    type="number"
                    step=".5"
                    value={p[k]}
                    onChange={(e) => edit({ [k]: Number(e.target.value) })}
                  />
                </label>
              ),
            )}
            {p.kind === "portal" && (
              <label>
                Destination
                <select
                  value={p.target}
                  onChange={(e) => edit({ target: e.target.value })}
                >
                  <option value="">Disconnected</option>
                  {worlds
                    .filter((w) => !w.archived)
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {p.kind === "door" && (
              <button onClick={() => edit({ open: !p.open })}>
                {p.open ? "Close" : "Open"}
              </button>
            )}
            <button
              disabled={scene.parts.length >= WORLD_PART_LIMIT}
              onClick={() => add({ ...p, id: crypto.randomUUID(), x: p.x + 2 })}
            >
              Clone
            </button>
            <button
              onClick={() => {
                patch({ parts: scene.parts.filter((o) => o !== p) });
                select("");
              }}
            >
              Remove
            </button>
          </>
        )}
      </details>
      <details>
        <summary>World & atmosphere</summary>
        {(
          [
            "name",
            "domain",
            "institution",
            "description",
            "sky",
            "ground",
          ] as const
        ).map((k) => (
          <label key={k}>
            {k}
            <input
              maxLength={k === "description" ? 500 : 100}
              type={["sky", "ground"].includes(k) ? "color" : "text"}
              value={scene[k]}
              onChange={(e) => patch({ [k]: e.target.value })}
            />
          </label>
        ))}
        <label>
          Light
          <input
            type="range"
            min=".2"
            max="5"
            step=".1"
            value={scene.light}
            onChange={(e) => patch({ light: +e.target.value })}
          />
        </label>
        <button onClick={() => patch({ archived: !scene.archived })}>
          {scene.archived ? "Reactivate" : "Archive"}
        </button>
      </details>
      <details>
        <summary>Identity & access</summary>
        <label>
          Avatar
          <input
            value={scene.avatar}
            maxLength={100}
            onChange={(e) => patch({ avatar: e.target.value })}
          />
        </label>
        <label>
          Tint
          <input
            type="color"
            value={scene.tint}
            onChange={(e) => patch({ tint: e.target.value })}
          />
        </label>
        <p>
          Simulated profile · no live presence. Approved staff can view this
          world and its components after save.
        </p>
        {!eligible.length && <p>No viewers configured</p>}
        {Array.from(new Set([...eligible, ...scene.viewers])).map((id) => (
          <label key={id}>
            {id}
            <input
              type="checkbox"
              checked={scene.viewers.includes(id)}
              disabled={!eligible.includes(id) && !scene.viewers.includes(id)}
              onChange={(e) =>
                patch({
                  viewers: e.target.checked
                    ? [...scene.viewers, id]
                    : scene.viewers.filter((x) => x !== id),
                })
              }
            />
          </label>
        ))}
      </details>
    </>
  );
}
