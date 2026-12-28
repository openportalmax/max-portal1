import { lazy, Suspense, useState, useEffect } from "react";
import {
  Link,
  NavLink,
  Routes,
  Route,
  useLocation,
  useNavigate,
} from "react-router-dom";
import Globe from "../world/Globe";
import { activeDistricts } from "../world/districts";
import { readVisit, saveVisit } from "../world/worldVisit";
import SceneBoundary from "../world/SceneBoundary";
import { discover, unavailable } from "./directory";
import "../world/world.css";
import "./space.css";
const Worlds = lazy(() => import("./Worlds"));

function Home() {
  const navigate = useNavigate();
  const visit = readVisit();
  const last = activeDistricts.find((item) => item.id === visit.last);
  return (
    <>
      <p className="immersive-eyebrow">MAX UNIVERSE / GLOBAL ENTRY</p>
      <h1>Where will you go?</h1>
      <div className="sp-actions">
        <Link className="button" to="/space/mine">
          Create a space +
        </Link>
        <Link className="button" to="/space/try">
          Try a guest world
        </Link>
        {last && (
          <Link className="button" to={last.path}>
            Revisit {last.title} ↗
          </Link>
        )}
      </div>
      <Globe
        onOpen={(id) => {
          const district = activeDistricts.find((item) => item.id === id);
          if (district) {
            saveVisit({ ...readVisit(), last: id });
            navigate(district.path);
          }
        }}
      />
    </>
  );
}
function Apps() {
  const [query, setQuery] = useState("");
  const items = discover(query);
  return (
    <>
      <h1>Applications</h1>
      <label>
        BEEMAX · Find a destination
        <input
          type="search"
          maxLength={120}
          placeholder="Try “play chess” or “open marketplace”"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <p>Search this directory only. Live web search is unavailable.</p>
      <div className="sp-grid">
        {items.map((item) => (
          <Link className="sp-card" key={item.path} to={item.path}>
            <strong>{item.name} ↗</strong>
            <p>{item.description}</p>
          </Link>
        ))}
      </div>
      {!items.length && (
        <p role="status">No matching destination. Try another name.</p>
      )}
      <details open={!items.length}>
        <summary>Unavailable applications ({unavailable.length})</summary>
        <dl>
          {unavailable.map(([name, note]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{note}</dd>
            </div>
          ))}
        </dl>
      </details>
    </>
  );
}

export default function SpacePortal() {
  const { pathname } = useLocation();
  useEffect(() => {
    const previous = document.title;
    document.title = "MAX Space Portal";
    window.scrollTo(0, 0);
    document.getElementById("sp-main")?.focus();
    return () => {
      document.title = previous;
    };
  }, [pathname]);
  return (
    <div className="space-entry">
      <nav aria-label="Space Portal">
        <Link className="logo" to="/space">
          MAX<span>SPACE PORTAL</span>
        </Link>
        <NavLink to="/space" end>
          Globe
        </NavLink>
        <NavLink to="/space/apps">Applications</NavLink>
        <NavLink to="/space/mine">My spaces</NavLink>
        <Link to="/account" state={{ signInReturn: { to: "/space/mine" } }}>
          Account ↗
        </Link>
      </nav>
      {import.meta.env.DEV &&
        import.meta.env.VITE_MARKETPLACE_PREVIEW === "true" && (
          <div className="preview-banner">
            Local preview · Sample catalog. Sign-in unavailable.
          </div>
        )}
      <main id="sp-main" tabIndex={-1}>
        <SceneBoundary
          key={pathname}
          message="Unable to open this page. Reload or choose another destination."
        >
          <Suspense fallback={<p role="status">Opening your workspace…</p>}>
            <Routes>
              <Route index element={<Home />} />
              <Route path="apps" element={<Apps />} />
              <Route path="mine" element={<Worlds />} />
              <Route path="mine/:id" element={<Worlds />} />
              <Route path="try" element={<Worlds guest />} />
              <Route path="*" element={<h1>Destination not found</h1>} />
            </Routes>
          </Suspense>
        </SceneBoundary>
      </main>
    </div>
  );
}
