import { useState, useEffect, useRef } from "react";
import { api, type ApiError } from "../api/client";
import { useGovernor } from "../layouts/GovernorLayout";
import {
  valid,
  WORLD_SAVE_BYTES,
  WORLD_PART_LIMIT,
  type Scene,
  type Summary,
  type WorldCheckpoint,
  type WorldCheckpointSummary,
} from "../../../../src/virtual";
import { create, plans } from "./templates";
import Inspector from "./Inspector";
import Stage from "./Stage";
import Directory from "./Directory";
import ComponentLibrary from "./ComponentLibrary";
import MeshImport from "./MeshImport";
import "./workspace.css";

type Library = { edit: boolean; eligible: string[]; worlds: Summary[] };
type Snapshot = { scene: Scene; version: number };
const endpoint = "/api/virtual";
const recoveryEndpoint = endpoint + "?checkpoints";
export default function Workspace() {
  const { actorId } = useGovernor();
  const [library, setLibrary] = useState<Library>();
  const [recovery, setRecovery] = useState<WorldCheckpointSummary[]>();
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
  const pending = useRef<
    { id: string; version: number; scene: Scene; key: string } | undefined
  >(undefined);
  const running = useRef(false);
  const [doors, setDoors] = useState<Record<string, boolean>>({});
  const [following, setFollowing] = useState(false);
  const scene = doc?.scene;
  const dirty = !!library?.edit && !!scene && scene !== saved.current;
  const load = async () => {
    setLibrary(await api<Library>(endpoint));
  };
  const loadRecovery = async () =>
    setRecovery(
      (await api<{ checkpoints: WorldCheckpointSummary[] }>(recoveryEndpoint))
        .checkpoints,
    );
  async function run(job: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    lock(true);
    say("");
    try {
      await job();
    } catch (e) {
      say(e instanceof Error ? e.message : "Request failed. Retry or reopen.");
    } finally {
      running.current = false;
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
  const viewing = doc?.id;
  useEffect(() => {
    if (!viewing || !following || !library || library.edit) return;
    const id = viewing;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let request: AbortController;
    async function refresh() {
      request = new AbortController();
      try {
        const snapshot = await api<Snapshot>(endpoint + "?id=" + id, {
          signal: AbortSignal.any([request.signal, AbortSignal.timeout(8000)]),
        });
        if (!active) return;
        setDoc((current) =>
          current?.id === id && snapshot.version > current.version
            ? { ...snapshot, id }
            : current,
        );
        say("Following saved revisions.");
      } catch (cause) {
        if (!active) return;
        const status = (cause as ApiError).status;
        if (status === 401 || status === 403 || status === 404) {
          setFollowing(false);
          setDoc(undefined);
          setLibrary(undefined);
          say("This world is no longer available to your session.");
          return;
        }
        say("Could not check for updates. Showing the last verified revision.");
      }
      timer = setTimeout(refresh, 10000);
    }
    void refresh();
    return () => {
      active = false;
      clearTimeout(timer);
      request?.abort();
    };
  }, [viewing, following, library]);
  useEffect(() => {
    setDoors({});
  }, [viewing, doc?.version]);
  function leave() {
    return (
      !dirty ||
      confirm(
        "Leave this world? Edits after your last save or recovery point will be lost.",
      )
    );
  }
  function enter(
    scene: Scene,
    id: string = crypto.randomUUID(),
    version = 0,
    draft = false,
  ) {
    pending.current = undefined;
    setFollowing(false);
    setDoors({});
    saved.current = version && !draft ? scene : undefined;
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
    const body = JSON.stringify({ scene: doc.scene, version: doc.version });
    if (new Blob([body]).size > WORLD_SAVE_BYTES) {
      throw Error("This world exceeds the 512 KiB save limit.");
    }
    const last = pending.current;
    const key =
      last?.id === doc.id &&
      last.version === doc.version &&
      last.scene === doc.scene
        ? last.key
        : crypto.randomUUID();
    pending.current = { ...doc, key };
    const { version } = await api<{ version: number }>(
      endpoint + "?id=" + doc.id,
      {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body,
        signal: AbortSignal.timeout(15000),
      },
    );
    pending.current = undefined;
    saved.current = doc.scene;
    setDoc({ ...doc, version });
    seek(version);
    say("Saved revision " + version);
    try {
      await load();
    } catch {
      say("Saved revision " + version + ". World directory could not refresh.");
    }
  }
  async function checkpoint() {
    if (!doc) return;
    // Load the known tokens before the first write, then compare on the server.
    const list =
      recovery ??
      (await api<{ checkpoints: WorldCheckpointSummary[] }>(recoveryEndpoint))
        .checkpoints;
    const existing = list.find((entry) => entry.id === doc.id);
    if (existing && !confirm("Replace this world's previous recovery point?"))
      return;
    const token = crypto.randomUUID();
    const body = JSON.stringify({
      scene: doc.scene,
      version: doc.version,
      expected: existing?.token ?? null,
      token,
    });
    if (new Blob([body]).size > WORLD_SAVE_BYTES)
      throw Error("Recovery point exceeds the 512 KiB save limit.");
    try {
      await api(recoveryEndpoint + "&id=" + doc.id, {
        method: "POST",
        body,
        signal: AbortSignal.timeout(15000),
      });
    } catch (cause) {
      setRecovery(undefined);
      // A lost response can follow a committed write. Reconcile against the
      // owner-only receipt before asking to replace a newer point.
      const recorded = await api<WorldCheckpoint>(
        recoveryEndpoint + "&id=" + doc.id,
        { signal: AbortSignal.timeout(15000) },
      ).catch(() => undefined);
      if (
        recorded?.token !== token ||
        recorded.version !== doc.version ||
        JSON.stringify(recorded.scene) !== JSON.stringify(doc.scene)
      )
        throw cause;
    }
    try {
      await loadRecovery();
    } catch {
      setRecovery(undefined);
    }
    say("Private recovery point recorded. Shared revision unchanged.");
  }
  async function recover(id: string) {
    const point = await api<WorldCheckpoint>(recoveryEndpoint + "&id=" + id);
    if (point.version !== point.currentVersion) {
      enter({
        ...point.scene,
        name: (point.scene.name + " recovery").slice(0, 100),
        viewers: [],
        archived: false,
      });
      say("The saved world changed. Recovered as a new private draft.");
    } else {
      enter(
        {
          ...point.scene,
          viewers: point.recoveryViewers ?? [],
        },
        point.id,
        point.version,
        true,
      );
      say(
        point.scene.viewers.length !== point.recoveryViewers?.length
          ? "Recovered draft. Review membership before saving. Pending or expired invitations were excluded."
          : "Recovered private draft. Save to append a world revision.",
      );
    }
  }
  function pick(id: string) {
    const p = scene?.parts.find((x) => x.id === id);
    if (!scene || !p || running.current) return;
    select(id);
    if (mode === "Build") return;
    if (p.kind === "door") {
      if (library?.edit) {
        change({
          ...scene,
          parts: scene.parts.map((o) =>
            o === p ? { ...p, open: !p.open } : o,
          ),
        });
      } else {
        setDoors((current) => ({ ...current, [id]: !(current[id] ?? p.open) }));
      }
    }
    if (p.kind === "portal") {
      if (
        p.target &&
        library?.worlds.some((w) => w.id === p.target && !w.archived)
      )
        open(p.target);
      else say("This portal has no available destination.");
    }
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
                    setFollowing(false);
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
              {!library.edit && (
                <button
                  aria-pressed={following}
                  onClick={() => setFollowing(!following)}
                >
                  Follow saved updates
                </button>
              )}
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
                    {pending.current?.scene === scene ? "Retry save" : "Save"}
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
                  <button
                    disabled={!dirty || !valid(scene)}
                    onClick={() => run(checkpoint)}
                  >
                    Record recovery point
                  </button>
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
                  doors={doors}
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
                <aside>
                  <Inspector
                    scene={scene}
                    change={change}
                    selected={selected}
                    select={select}
                    worlds={library.worlds}
                    eligible={library.eligible}
                  />
                  <MeshImport
                    disabled={scene.parts.length >= WORLD_PART_LIMIT}
                    triangles={scene.parts.reduce(
                      (n, p) => n + (p.mesh?.triangles.length ?? 0) / 3,
                      0,
                    )}
                    insert={(part) => {
                      change({ ...scene, parts: [...scene.parts, part] });
                      select(part.id);
                    }}
                    run={run}
                  />
                  <ComponentLibrary
                    source={
                      !dirty && doc.version
                        ? { id: doc.id, version: doc.version }
                        : undefined
                    }
                    selected={
                      scene.parts.some((p) => p.id === selected) ? selected : ""
                    }
                    count={scene.parts.length}
                    worlds={library.worlds}
                    insert={(part) => {
                      change({ ...scene, parts: [...scene.parts, part] });
                      select(part.id);
                    }}
                    run={run}
                  />
                </aside>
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
                          if (file.size > WORLD_SAVE_BYTES)
                            throw Error("Maximum 512 KiB");
                          const s = JSON.parse(await file.text());
                          if (!valid(s)) throw Error("Invalid backup");
                          enter({ ...s, viewers: [] });
                        });
                    }}
                  />
                </label>
              </form>
            )}
            <Directory
              worlds={library.worlds}
              open={open}
              refresh={() => void run(load)}
            />
            {library.edit && (
              <details>
                <summary>
                  Private recovery points
                  {recovery ? " · " + recovery.length : ""}
                </summary>
                <p>
                  Recovery points survive sign-out and are visible only to the
                  Architect. They do not update the shared world.
                </p>
                <button onClick={() => run(loadRecovery)}>
                  {recovery
                    ? "Refresh recovery points"
                    : "Load recovery points"}
                </button>
                {recovery?.map((point) => (
                  <div key={point.id} className="mv-row">
                    <span>
                      {point.name} · base v{point.version} · {point.updated} UTC
                    </span>
                    <button onClick={() => run(() => recover(point.id))}>
                      Recover {point.name}
                    </button>
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            "Delete this private recovery point? Saved revisions will remain.",
                          )
                        )
                          void run(async () => {
                            await api(recoveryEndpoint + "&id=" + point.id, {
                              method: "POST",
                              body: JSON.stringify({ remove: point.token }),
                            });
                            await loadRecovery();
                          });
                      }}
                    >
                      Delete recovery point
                    </button>
                  </div>
                ))}
              </details>
            )}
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
