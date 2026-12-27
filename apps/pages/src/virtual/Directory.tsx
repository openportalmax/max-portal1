import { useState } from "react";
import type { Summary } from "../../../../src/virtual";

export default function Directory({
  worlds,
  open,
  refresh,
}: {
  worlds: Summary[];
  open: (id: string) => void;
  refresh: () => void;
}) {
  const [query, setQuery] = useState("");
  const [archived, showArchived] = useState(false);
  const byId = new Map(worlds.map((world) => [world.id, world]));
  const domains = new Map<string, Map<string, Summary[]>>();
  for (const world of worlds) {
    if (
      (world.archived && !archived) ||
      ![world.name, world.domain, world.institution].some((s) =>
        s.toLowerCase().includes(query.trim().toLowerCase()),
      )
    )
      continue;
    const institutions =
      domains.get(world.domain) ?? new Map<string, Summary[]>();
    domains.set(world.domain, institutions);
    const group = institutions.get(world.institution) ?? [];
    institutions.set(world.institution, [...group, world]);
  }
  return (
    <section aria-label="Digital Universe">
      <h2>Digital Universe</h2>
      <div className="mv-row">
        <label>
          Find a world{" "}
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="mv-row">
          <input
            type="checkbox"
            checked={archived}
            onChange={(e) => showArchived(e.target.checked)}
          />{" "}
          Include archived worlds
        </label>
        <button onClick={refresh}>Refresh directory</button>
      </div>
      {!domains.size && <p>No matching worlds.</p>}
      {Array.from(domains, ([domain, institutions]) => (
        <section key={domain} className="mv-domain">
          <h3>{domain}</h3>
          {Array.from(institutions, ([institution, group]) => (
            <section key={institution}>
              <h4>{institution}</h4>
              <div className="mv-world-grid">
                {group.map((world) => (
                  <article className="mv-card" key={world.id}>
                    <small>
                      {world.archived ? "Archived" : "Active"} / v
                      {world.version} / {world.components} components
                    </small>
                    <strong>{world.name}</strong>
                    <span>{world.saved} UTC</span>
                    <button onClick={() => open(world.id)}>
                      Open {world.name}
                    </button>
                    <details>
                      <summary>
                        Destinations · {world.destinations.length}
                      </summary>
                      {!world.destinations.length && (
                        <p>No accessible destinations.</p>
                      )}
                      {world.destinations.map((id) => {
                        const target = byId.get(id);
                        return (
                          target && (
                            <button key={id} onClick={() => open(id)}>
                              {target.name}
                            </button>
                          )
                        );
                      })}
                    </details>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </section>
      ))}
    </section>
  );
}
