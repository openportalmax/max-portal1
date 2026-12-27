import type { Scene, Part } from "../../../../src/virtual";
export const plans: Record<string, string[]> = {
  Headquarters: ["Reception", "Operations", "Boardroom", "Strategy"],
  Office: ["Lobby", "Workspace", "Meeting room"],
  "Sports agency": ["Talent", "Contracts", "Coaching"],
  "Sports facility": ["Arena", "Training", "Locker room"],
  University: ["Lecture hall", "Library", "Research", "Student centre"],
  School: ["Classroom", "Library", "Playground"],
  "Art institute": ["Atelier", "Exhibition", "Archive"],
  Museum: ["Atrium", "Collection", "Conservation"],
  Gallery: ["East gallery", "West gallery"],
  "Entertainment district": ["Theatre", "Stage", "Plaza", "Club"],
  "Media studio": ["Control", "Recording", "Production"],
  "Commercial centre": ["Showroom", "Stockroom", "Service"],
  "Research lab": ["Lab", "Analysis", "Equipment"],
  Residence: ["Living room", "Bedroom", "Kitchen"],
  Civilization: ["Council", "Market", "Academy", "Gardens", "Port", "Palace"],
  Custom: [],
};
export function part(kind: Part["kind"], x = 0, z = 0): Part {
  const room = kind === "room";
  return {
    id: crypto.randomUUID(),
    name: kind,
    kind,
    x,
    y: 0,
    z,
    width: room ? 9 : 2,
    height: room ? 4 : kind === "door" ? 3 : 2,
    depth: room ? 8 : kind === "door" ? 0.2 : 2,
    turn: 0,
    color: room ? "#a6c7ce" : "#f5b763",
    finish: "stone",
    group: "Central",
    target: "",
    open: false,
  };
}
export function create(name: string, plan: string): Scene {
  const parts = plans[plan].flatMap((group, i) => {
    const x = i % 2 ? 6 : -6,
      z = 4 - Math.floor(i / 2) * 12;
    return [
      { ...part("room", x, z), group, name: group },
      { ...part("door", x, z + 4), group, name: group + " door" },
      {
        ...part(
          plan === "Gallery"
            ? "orb"
            : plan === "Sports facility"
              ? "pillar"
              : "block",
          x,
          z,
        ),
        group,
        height: 1,
        name: group + " centrepiece",
        finish: "metal" as const,
      },
      { ...part("tree", x + 5, z + 4), height: 4, color: "#37ac90", group },
    ];
  });
  return {
    name,
    domain: "MAX",
    institution: plan,
    description: "",
    avatar: "Architect",
    tint: "#ffaf60",
    sky: "#213754",
    ground: "#29475a",
    light: 2,
    archived: false,
    viewers: [],
    parts,
  };
}
