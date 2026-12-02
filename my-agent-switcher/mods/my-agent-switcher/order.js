// Ordering: most-recently-used order, grouping by space, moving the selection, the visible span.
// Pure functions only, nothing imported from herdr (they return new values).

export const HEADER_HEIGHT = 26;
export const ROW_HEIGHT = 34;
export const LINE_GAP = 1;

/** A new recent list with address first. Agents that are gone (not in `live`) are dropped. */
export function pushRecent(recent, address, live) {
  const kept = (Array.isArray(recent) ? recent : []).filter((x) => x !== address && live.has(x));
  return address && live.has(address) ? [address, ...kept] : kept;
}

export function sameList(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Most recently used first. Agents never used come last, in Herdr's own order. */
export function byRecent(agents, recent) {
  const rank = (a) => {
    const i = recent.indexOf(a.address);
    return i < 0 ? recent.length : i;
  };
  return agents
    .map((a, i) => ({ a, i }))
    .sort((x, y) => rank(x.a) - rank(y.a) || x.i - y.i)
    .map((x) => x.a);
}

/** Groups by space, keeping the order. A space sits where it first appears. */
export function groupBySpace(agents, spaceOf) {
  return agents.reduce((groups, a) => {
    const space = spaceOf(a);
    return groups.some((g) => g.space === space)
      ? groups.map((g) => (g.space === space ? { ...g, agents: [...g.agents, a] } : g))
      : [...groups, { space, agents: [a] }];
  }, []);
}

/** The agent to select at open: the one before this. The most recent one if you are not in an agent. */
export function initialSelection(mru, current) {
  if (!mru.length) return null;
  const at = current && mru[0] === current && mru.length > 1 ? 1 : 0;
  return mru[at];
}

/** The lines to draw: a space header, then its agent rows. */
export function buildLines(groups) {
  return groups.flatMap((g) => [
    { kind: "header", space: g.space, count: g.agents.length, height: HEADER_HEIGHT },
    ...g.agents.map((agent) => ({ kind: "row", agent, height: ROW_HEIGHT })),
  ]);
}

/** The address `by` steps along the visible order (wraps around). */
export function step(addresses, current, by) {
  const n = addresses.length;
  if (!n) return null;
  const i = addresses.indexOf(current);
  return i < 0 ? addresses[0] : addresses[(((i + by) % n) + n) % n];
}

const span = (lines, from, to) =>
  lines.slice(from, to + 1).reduce((sum, l) => sum + l.height + LINE_GAP, 0);

/** The span [start, end) of lines to draw within maxHeight so the selected line is in. */
export function visibleRange(lines, selected, maxHeight) {
  if (!lines.length) return { start: 0, end: 0 };
  const sel = Math.max(0, Math.min(selected, lines.length - 1));
  let start = 0;
  while (start < sel && span(lines, start, sel) > maxHeight) start += 1;
  let end = sel + 1;
  while (end < lines.length && span(lines, start, end) <= maxHeight) end += 1;
  return { start, end };
}

/**
 * From whether Ctrl/Cmd was down (was: true/false, null if unknown) and the new modifier
 * state, decides the next state and whether to switch. Opened by a key it starts down, so
 * when unknown and both Ctrl and Cmd are up it counts as let go (even with Shift still down).
 */
export function modifierStep(was, modifiers) {
  const held = Boolean(modifiers?.control || modifiers?.platform);
  return { held, commit: !held && was !== false };
}
