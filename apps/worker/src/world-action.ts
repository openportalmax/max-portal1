import type { WorldAction } from "../../../max-core/world/proof.js";

export function parseAction(raw: unknown): WorldAction | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const action = raw as Record<string, unknown>;
  if (action.type === "enable-agent" && Object.keys(action).length === 1) return { type: "enable-agent" };
  if (action.type === "enter" && Object.keys(action).length === 1) return { type: "enter" };
  if (action.type === "advance" && Object.keys(action).length === 1) return { type: "advance" };
  if (Object.keys(action).length !== 2) return null;
  if (action.type === "move" && typeof action.direction === "string" && ["north", "south", "east", "west"].includes(action.direction))
    return { type: "move", direction: action.direction as "north" | "south" | "east" | "west" };
  if (action.type === "interact" && typeof action.choice === "string" && ["greet", "help"].includes(action.choice))
    return { type: "interact", choice: action.choice as "greet" | "help" };
  return null;
}
