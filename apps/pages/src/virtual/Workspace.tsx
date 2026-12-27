import { useState, useEffect, useRef } from "react";
import { api } from "../api/client";
import { useGovernor } from "../layouts/GovernorLayout";
import { valid, type Scene, type Summary } from "../../../../src/virtual";
import { create, plans } from "./templates";
import Inspector from "./Inspector";
import Stage from "./Stage";
import "./workspace.css";

type Library = { edit: boolean; eligible: string[]; worlds: Summary[] };
type Snapshot = { scene: Scene; version: number };
const endpoint = "/api/virtual";
export default function Workspace() {
  const { actorId } = useGovernor();
  const [library, setLibrary] = useState<Library>();
  const [doc, setDoc] = useState<Snapshot & { id: string }>();
  const [past, undo] = useState<Scene[]>([]),
    [future, redo] = useState<Scene[]>([]);
  const [name, title] = useState(""),
    [plan, choose] = useState("Headquarters"),
    [selected, select] = useState("");
  const [mode, view] = useState("Build"),
    [busy, lock] = useState(false),
    [message, say] = useState(""),
    [revision, seek] = useState(1);
  const saved = useRef<Scene | undefined>(undefined);
  const scene = doc?.scene;
  const dirty = !!library?.edit && scene !== saved.current;
  const load = async () => setLibrary(await api<Library>(endpoint));
  async function run(job: () => Promise<void>) {
    lock(true);
    say("");
    try {
      await job();
    } catch (e) {
      say(e instanceof Error ? e.message : "Request failed. Retry or reopen.");
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    void run(load);
  }, []);
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function leave() {
    return !dirty || confirm("Discard unsaved edits?");
  }
  function enter(scene: Scene, id: string = crypto.randomUUID(), version = 0) {
    saved.current = version ? scene : undefined;
    setDoc({ scene, id, version });
    undo([]);
    redo([]);
    select("");
    seek(version || 1);
    view("Build");
    say("");
  }
  function open(id: string) {
    if (leave())
      void run(async () => {
        const result = await api<Snapshot>(endpoint + "?id=" + id);
        enter(result.scene, id, result.version);
      });
  }
  function change(next: Scene) {
    if (!doc || busy) return;
    undo([...past.slice(-49), doc.scene]);
    redo([]);
    setDoc({ ...doc, scene: next });
  }
  async function save() {
    if (!doc) return;
    const { version } = await api<{ version: number }>(
      endpoint + "?id=" + doc.id,
      {
        method: "POST",
        body: JSON.stringify({ scene: doc.scene, version: doc.version }),
      },
    );
    saved.current = doc.scene;
    setDoc({ ...doc, version });
    seek(version);
    say("Saved revision " + version);
    await load();
  }
  function pick(id: string) {
    const p = scene?.parts.find((x) => x.id === id);
    if (!scene || !p || busy) return;
    select(id);
    if (mode === "Build") return;
    if (p.kind === "door")
      change({
        ...scene,
        parts: scene.parts.map((o) => (o === p ? { ...p, open: !p.open } : o)),
      });
    if (p.kind === "portal" && p.target) open(p.target);
  }
  function backup() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(scene)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "private-world.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const broken = scene?.parts.filter(
    (p) =>
      p.kind === "portal" &&
      !library?.worlds.some((w) => w.id === p.target && !w.archived),
  );
  return (
    <section className="mv">
      <header>
        <div>
          <small>MAX VIRTUAL / PRIVATE</small>
          <h1>{scene?.name || "Architect Workspace"}</h1>
        </div>
        <span>
          {actorId} ·{" "}
          {library
            ? library.edit
              ? "Architect"
              : "Viewer"
            : "Checking access"}
        </span>
      </header>
      <p role="status">{busy ? "Connecting…" : message}</p>
      <fieldset disabled={busy}>
        {!library ? (
          <button onClick={() => run(load)}>Retry</button>
        ) : doc && scene ? (
          <>
            <div className="mv-row">
              <button
                onClick={() => {
                  if (leave()) {
                    setDoc(undefined);
                    saved.current = undefined;
                    void run(load);
                  }
                }}
              >
                ← Worlds
              </button>
              {["Build", "Walk", "Follow"].map((m) => (
                <button
                  key={m}
                  aria-pressed={mode === m}
                  onClick={() => view(m)}
                >
                  {m === "Build" && !library.edit ? "Orbit" : m}
                </button>
              ))}
              {library.edit && (
                <>
                  <button
                    disabled={!past.length}
                    onClick={() => {
                      redo([scene, ...future]);
                      setDoc({ ...doc, scene: past[past.length - 1] });
                      undo(past.slice(0, -1));
                    }}
                  >
                    Undo
                  </button>
                  <button
                    disabled={!future.length}
                    onClick={() => {
                      undo([...past, scene]);
                      setDoc({ ...doc, scene: future[0] });
                      redo(future.slice(1));
                    }}
                  >
                    Redo
                  </button>
                  <button
                    className="primary"
                    disabled={!dirty || !valid(scene)}
                    onClick={() => run(save)}
                  >
                    Save
                  </button>
                  <button
                    onClick={() =>
                      enter({
                        ...scene,
                        name: (scene.name + " copy").slice(0, 100),
                        viewers: [],
                        archived: false,
                      })
                    }
                  >
                    Duplicate
                  </button>
                  <button onClick={backup}>Backup JSON</button>
                </>
              )}
              v{doc.version} {dirty ? "· Unsaved" : ""}{" "}
              {scene.archived ? "· Archived" : ""}
            </div>
            <div className="mv-layout">
              <div>
                <Stage
                  key={doc.id}
                  scene={scene}
                  mode={mode}
                  selected={selected}
                  pick={pick}
                />
                <p>
                  {mode === "Build"
                    ? "Drag to orbit · Scroll to zoom · Click to select"
                    : "Drag to look · WASD to walk · Click doors or portals"}{" "}
                  · {scene.parts.find((o) => o.id === selected)?.name}
                </p>
                <p>
                  {scene.domain} / {scene.institution} · {scene.description} ·
                  Avatar: {scene.avatar}
                </p>
                {!!broken?.length && (
                  <p>
                    Disconnected portals: {broken.map((o) => o.name).join(", ")}
                  </p>
                )}
                {!valid(scene) && (
                  <p role="alert">
                    Check names, dimensions (0.1–100), position and rotation
                    (±360), and membership (10 max).
                  </p>
                )}
                {library.edit && doc.version > 0 && (
                  <div className="mv-row">
                    <label>
                      Revision{" "}
                      <input
                        type="number"
                        min="1"
                        max={doc.version}
                        value={revision}
                        onChange={(e) => seek(+e.target.value)}
                      />
                    </label>
                    <button
                      disabled={
                        revision < 1 ||
                        revision > doc.version ||
                        !Number.isInteger(revision)
                      }
                      onClick={() =>
                        run(async () => {
                          const old = await api<Snapshot>(
                            endpoint + "?id=" + doc.id + "&version=" + revision,
                          );
                          change({
                            ...old.scene,
                            viewers: scene.viewers,
                            archived: scene.archived,
                          });
                          say("Restored draft. Save to append.");
                        })
                      }
                    >
                      Restore as draft
                    </button>
                    <button onClick={() => open(doc.id)}>Reload latest</button>
                  </div>
                )}
              </div>
              {library.edit && mode === "Build" && (
                <Inspector
                  scene={scene}
                  change={change}
                  selected={selected}
                  select={select}
                  worlds={library.worlds}
                  eligible={library.eligible}
                />
              )}
            </div>
          </>
        ) : (
          <>
            {library.edit && (
              <form
                className="mv-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (name.trim()) enter(create(name.trim(), plan));
                }}
              >
                <label>
                  World name
                  <input
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => title(e.target.value)}
                  />
                </label>
                <label>
                  Starting environment
                  <select value={plan} onChange={(e) => choose(e.target.value)}>
                    {Object.keys(plans).map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <button className="primary">Create world</button>
                <label>
                  Restore private backup
                  <input
                    type="file"
                    accept=".json"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file)
                        void run(async () => {
                          if (file.size > 180000) throw Error("Maximum 180 KB");
                          const s = JSON.parse(await file.text());
                          if (!valid(s)) throw Error("Invalid backup");
                          enter({ ...s, viewers: [] });
                        });
                    }}
                  />
                </label>
              </form>
            )}
            <h2>Environments · {library.worlds.length}</h2>
            <div className="mv-row">
              {library.worlds.map((w) => (
                <button
                  className="mv-card"
                  key={w.id}
                  onClick={() => open(w.id)}
                >
                  <small>
                    {w.archived ? "Archived" : "Active"} / v{w.version}
                  </small>
                  <strong>{w.name}</strong>
                  {w.saved} UTC
                </button>
              ))}
            </div>
            <details>
              <summary>Connections & operations</summary>
              <p>
                Portal staff session · D1 connected · Components inherit world
                access. Save before leaving. Backups include private scene data.
              </p>
              <p>Unavailable · no qualified connection</p>
              {[
                "Canvas",
                "Lexicon",
                "AR",
                "World",
                "Reality",
                "JAS / Art",
                "Sports",
                "Games",
                "Media",
                "Institute",
                "Marketplace",
              ].map((k) => (
                <button disabled key={k}>
                  {k}
                </button>
              ))}
            </details>
          </>
        )}
      </fieldset>
    </section>
  );
}
