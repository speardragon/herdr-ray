// Reading Herdr's current state: finding the space, names, colors, saving the recent list.

import { agents, spaces, panes, focused, shared, setShared } from "herdr";
import { agentName } from "./agent-name.js";
import { pushRecent, sameList } from "./order.js";

export const RECENT_KEY = "ray-agent-switcher.recent";
const SPACE_COLORS_KEY = "space.colors";
const SPACE_LOGOS_KEY = "space.logos";
const DEFAULT_SPACE_COLOR = "ansi6";
// The same values the sidebar (ray-sidebar) uses behind a logo.
const MARK = { ansi6: "#22a99a", ansi3: "#e3814f", ansi4: "#5b8def", ansi5: "#8b7cf6", ansi2: "#3fae6a", ansi1: "#d9649a" };

export function spaceOfAgent(agent) {
  const all = spaces();
  return all.find((s) => s.id === agent.space) ?? all.find((s) => (s.tabs ?? []).some((t) => t.id === agent.tab)) ?? null;
}

/** The group's key: the space id, or what the agent reports when the space isn't found. */
export function spaceKey(agent) {
  return spaceOfAgent(agent)?.id ?? agent.space ?? "";
}

/** The header name. On another machine, " · machine" is added. */
export function spaceLabel(agent) {
  const space = spaceOfAgent(agent);
  const name = space?.name || agent.space_name || "";
  return space?.machine ? `${name} · ${space.machine}` : name;
}

/** A space's color (what the sidebar keeps in shared "space.colors"). Read-only. */
export function spaceColor(spaceId, t) {
  const picked = (shared(SPACE_COLORS_KEY) ?? {})[spaceId] ?? DEFAULT_SPACE_COLOR;
  return picked.startsWith("#") ? picked : (MARK[picked] ?? t[picked] ?? t.accent);
}

/** A space's logo (what the sidebar keeps in shared "space.logos"): { emoji } | { image } | null. Read-only. */
export function spaceLogo(spaceId) {
  const logo = (shared(SPACE_LOGOS_KEY) ?? {})[spaceId];
  if (typeof logo?.image === "string" && logo.image) return { image: logo.image };
  if (typeof logo?.emoji === "string" && logo.emoji) return { emoji: logo.emoji };
  return null;
}

/** The letter used when there is no logo: the space name's first letter. */
export function spaceInitial(agent) {
  const name = spaceOfAgent(agent)?.name || agent.space_name || "";
  return [...name.trim()][0]?.toUpperCase() ?? "?";
}

export function nameOfAgent(agent) {
  const pane = panes().find((p) => p.terminal === agent.address);
  const tabId = pane?.tab ?? agent.tab;
  const tab = (spaceOfAgent(agent)?.tabs ?? []).find((x) => x.id === tabId);
  return agentName(agent, tab, pane?.cwd);
}

/** The address of the agent you are in now, or null. */
export function currentAgent() {
  const all = agents();
  const terminal = focused()?.terminal;
  return (all.find((a) => a.focused) ?? all.find((a) => a.address === terminal))?.address ?? null;
}

export function readRecent() {
  const value = shared(RECENT_KEY);
  return Array.isArray(value) ? value.filter((x) => typeof x === "string") : [];
}

/** Records address first in the recent list and returns the new list. Writes nothing if unchanged. */
export function remember(address) {
  const before = readRecent();
  const live = new Set(agents().map((a) => a.address));
  const after = pushRecent(before, address, live);
  if (!sameList(before, after)) setShared(RECENT_KEY, after);
  return after;
}
