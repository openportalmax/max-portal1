import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  applyWorldAction,
  createProofWorld,
  guideResponse,
  type WorldAction,
  type ProofWorld,
} from "../../../../max-core/world/proof";
import { ApiError, request, post } from "../api";
import SceneBoundary from "../world/SceneBoundary";
import { isSpaceId, mySpacesPath } from "./paths";

const Scene = lazy(
  () => import("../../../pages/src/components/proof-world/WorldScene"),
);
const path = "/api/account/spaces";
type Snapshot = { world: ProofWorld; version: number };
type Summary = { id: string; name: string; version: number };

function MapView({ world }: { world: ProofWorld }) {
  const { x, y } = world.player.position;
  const guide = world.resident.position;
  return (
    <div
      className="sp-map"
      role="img"
      aria-label={`You at ${x}, ${y}. Guide at ${guide.x}, ${guide.y}. Rock at 3, 3.`}
    >
      {Array.from({ length: 49 }, (_, i) => {
        const col = i % 7,
          row = Math.floor(i / 7);
        return (
          <span key={i}>
            {col === x && row === y ? "●" : ""}
            {col === guide.x && row === guide.y ? "◆" : ""}
            {i === 24 ? "▲" : ""}
          </span>
        );
      })}
    </div>
  );
}

function Workspace({
  snapshot,
  busy,
  act,
  guest,
}: {
  snapshot: Snapshot;
  busy: boolean;
  act: (action: WorldAction) => void;
  guest: boolean;
}) {
  const { world, version } = snapshot;
  const [three, setThree] = useState(false);
  const [share, setShare] = useState(false);
  return (
    <>
      <p className="immersive-eyebrow">
        {guest
          ? "GUEST / PROGRESS ENDS WHEN YOU LEAVE"
          : "PRIVATE / SAVED REVISION " + version}
      </p>
      <h1 dir="auto">{world.name}</h1>
      <div className="sp-grid">
        <section className="sp-card">
          <MapView world={world} />
          <p>● You &nbsp; ◆ Guide &nbsp; ▲ Rock · Hour {world.hour}</p>
          <button aria-expanded={three} onClick={() => setThree(!three)}>
            {three ? "Hide" : "Show"} 3D scene
          </button>
          {three && (
            <SceneBoundary message="Scene unavailable. Use the map.">
              <Suspense fallback={<p>Loading scene…</p>}>
                <Scene world={world} />
              </Suspense>
            </SceneBoundary>
          )}
        </section>
        <section className="sp-card">
          <h2>Explore</h2>
          <div className="sp-actions">
            {(["north", "west", "east", "south"] as const).map((direction) => (
              <button
                disabled={busy}
                key={direction}
                onClick={() => act({ type: "move", direction })}
              >
                {direction}
              </button>
            ))}
          </div>
          <p role="status">{busy ? "Saving…" : world.events.at(-1)}</p>
          <button disabled={busy} onClick={() => act({ type: "advance" })}>
            Advance one hour
          </button>
          <h2>World guide</h2>
          <p>{guideResponse(world)}</p>
          <div className="sp-actions">
            {(["greet", "help"] as const).map((choice) => (
              <button
                key={choice}
                disabled={busy}
                onClick={() => act({ type: "interact", choice })}
              >
                {choice}
              </button>
            ))}
          </div>
        </section>
      </div>
      <div className="sp-actions">
        <Link className="button" to="/space/mine">
          My spaces
        </Link>
        <button onClick={() => setShare(!share)} aria-expanded={share}>
          Share starter world
        </button>
      </div>
      {share && (
        <label>
          Copy this link to open a fresh world. Your private state stays
          private.
          <input
            readOnly
            onFocus={(e) => e.target.select()}
            value={location.origin + "/space/try"}
          />
        </label>
      )}
    </>
  );
}

export default function Worlds({ guest = false }: { guest?: boolean }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<Snapshot | Summary[] | null>(() =>
    guest
      ? {
          world: createProofWorld("guest", "First light", "Explorer"),
          version: 0,
        }
      : null,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  function fail(e: unknown) {
    if (e instanceof ApiError && e.status === 401) {
      setData(null);
      setError("Sign in to access your private spaces.");
      return;
    }
    setError(
      e instanceof ApiError && [400, 404, 409].includes(e.status)
        ? e.message
        : "Space service unavailable. Reload to check saved progress.",
    );
  }
  useEffect(() => {
    if (guest) return;
    if (id && !isSpaceId(id)) {
      setError("Space not found");
      return;
    }
    const controller = new AbortController();
    request<Snapshot | Summary[]>(id ? path + "/" + id : path, {
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(e);
      });
    return () => controller.abort();
  }, [guest, id]);
  async function create() {
    setBusy(true);
    setError("");
    try {
      const { world } = await post<Snapshot>(path, { name, key });
      navigate("/space/mine/" + world.id);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  async function act(action: WorldAction) {
    if (!data || Array.isArray(data) || busy) return;
    setBusy(true);
    setError("");
    try {
      setData(
        guest
          ? {
              world: applyWorldAction(data.world, action),
              version: data.version + 1,
            }
          : await post<Snapshot>(path + "/" + id, {
              version: data.version,
              action,
            }),
      );
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {error && (
        <div role="alert">
          <p>{error}</p>
          <div className="sp-actions">
            <Link
              className="button"
              state={{
                signInReturn: {
                  to:
                    id && isSpaceId(id)
                      ? mySpacesPath + "/" + id
                      : mySpacesPath,
                },
              }}
              to="/account"
            >
              Account
            </Link>
            <button onClick={() => location.reload()}>Reload</button>
            <Link className="button" to="/space/try">
              Try a guest world
            </Link>
          </div>
        </div>
      )}
      {!data && !error && <p role="status">Loading spaces…</p>}
      {data &&
        (Array.isArray(data) ? (
          <>
            <h1>My spaces</h1>
            <form
              className="sp-card"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim() && !busy) void create();
              }}
            >
              <label>
                Personal world name
                <input
                  required
                  maxLength={60}
                  value={name}
                  disabled={busy}
                  onChange={(e) => {
                    setName(e.target.value);
                    setKey(crypto.randomUUID());
                  }}
                />
              </label>
              <button disabled={busy || !name.trim() || data.length >= 20}>
                {busy ? "Creating…" : "Create world"}
              </button>
              <p>
                {data.length} / 20 private worlds · Organization access
                unavailable
              </p>
            </form>
            <h2>Resume</h2>
            {!data.length && (
              <p>No saved spaces yet. Create your first world above.</p>
            )}
            <div className="sp-grid">
              {data.map((item) => (
                <Link
                  className="sp-card"
                  key={item.id}
                  to={"/space/mine/" + item.id}
                >
                  <strong dir="auto">{item.name}</strong> · Revision{" "}
                  {item.version} ↗
                </Link>
              ))}
            </div>
          </>
        ) : (
          <Workspace snapshot={data} busy={busy} act={act} guest={guest} />
        ))}
    </>
  );
}
