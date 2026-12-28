import { parseIntent } from "../../../pages/src/bemax/routing/intent-parser";
import { chessSpaces } from "../../../../contracts/globe";
import { activeDistricts } from "../world/districts";

export const destinations = [
  {
    name: "Personal world",
    path: "/space/mine",
    description: "Create or resume a private simulation.",
    keywords: "create new my space resume",
  },
  {
    name: "World map",
    path: "/world",
    description: "Explore the plaza and its districts.",
    keywords: "globe 3d explore",
  },
  {
    name: "Guest world",
    path: "/space/try",
    description: "Explore a temporary simulation.",
    keywords: "guest try simulation",
  },
  ...activeDistricts.map((d) => ({
    name: d.title,
    path: d.path,
    description: d.description,
    keywords: d.capabilities.join(" "),
  })),
  {
    name: "MAX-CHESS workspace",
    path: "/max-chess",
    description: "Open the board, practice tools, and local tournaments.",
    keywords: "chess full application play",
  },
  ...chessSpaces.map(([name, action, fragment]) => ({
    name: "MAX-CHESS · " + name,
    path: "/max-chess#" + fragment,
    description: action + " in the local Chess workspace.",
    keywords: "chess",
  })),
  {
    name: "MAX Marketplace",
    path: "/#catalog",
    description: "Browse the public catalog.",
    keywords: "shopping listings",
  },
  ...["games", "sports", "media"].map((category) => ({
    name: "MAX-" + category.toUpperCase() + " listings",
    description:
      "Browse Marketplace listings only. Standalone product unavailable.",
    path: "/" + category + "#catalog",
    keywords: "catalog",
  })),
  ...(import.meta.env.DEV && import.meta.env.VITE_MARKETPLACE_PREVIEW === "true"
    ? [
        {
          name: "MAX-SPORTS sample reports",
          description: "Explore fictional reports in local preview.",
          path: "/sports/reports",
          keywords: "sports reports",
        },
      ]
    : []),
  {
    name: "Art Studio",
    path: "/art/studio",
    description: "Open the Marketplace studio.",
    keywords: "art",
  },
  {
    name: "My library",
    path: "/library",
    description: "View purchases with your account.",
    keywords: "downloads",
  },
];
export const unavailable = [
  [
    "MAX-GAMES / MGEOS",
    "Chess is available separately. No general game launcher.",
  ],
  ["MAX-SPORTS", "Reports are limited to sample previews."],
  ["MAX-MUSIC", "No verified streaming connection."],
  ["MAX-MEDIA", "Media listings are not a player."],
  ["JAS", "No verified institution connection."],
  ["MAX-GEOS", "No verified geographic workspace."],
  ["MAX-FINANCE", "No public accounting access."],
  ["MAX-SOVEREIGN", "Use Account for supported sign-in."],
  [
    "MAX-SIM",
    "Personal worlds use local simulation rules. No standalone platform.",
  ],
  ["MAX-VIRTUAL", "No public creation service."],
  ["MAX-REALITY", "No qualified live environment."],
  ["MY GM JOURNEY", "No verified application link."],
];
export function discover(query: string) {
  const intent = parseIntent(query);
  // Only public catalog handoffs are eligible. Never execute a tool or staff target.
  if (intent.type === "navigate") {
    switch (intent.target) {
      case "marketplace":
        return destinations.filter((item) => item.path === "/#catalog");
      case "max-games":
        return destinations.filter(
          (item) =>
            item.path === "/games#catalog" ||
            item.path === "/world/chess" ||
            item.path === "/max-chess",
        );
      case "max-media":
        return destinations.filter((item) => item.path === "/media#catalog");
      case "max-sports":
        return destinations.filter((item) => item.path.startsWith("/sports"));
      default:
        return [];
    }
  }
  if (intent.type !== "query") return [];
  const words = query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(
      (w) =>
        w &&
        ![
          "please",
          "open",
          "the",
          "a",
          "to",
          "go",
          "show",
          "me",
          "max",
          "play",
          "my",
          "with",
          "view",
          "navigate",
        ].includes(w),
    );
  // A direct match by name should win over a generic description.
  const direct = destinations.filter(({ name }) => {
    const terms = name.toLowerCase().split(/[^\p{L}\p{N}]+/u);
    return words.every((word) => terms.includes(word));
  });
  if (direct.length) return direct;
  return destinations.filter((item) =>
    words.every((w) =>
      (item.name + " " + item.keywords + " " + item.description)
        .toLowerCase()
        .includes(w),
    ),
  );
}
