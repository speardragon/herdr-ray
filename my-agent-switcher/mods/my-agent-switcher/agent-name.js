// An agent's name: the tab's name, else the terminal's title, else the program's name.
// Pure functions only, nothing imported from herdr.

const EFFORTS = "none|minimal|low|medium|high|xhigh|max";
const CONTEXT_PART = /^Context \d+% used$/;
const MODEL_PART = new RegExp(`^\\S+ (${EFFORTS})$`);
const THREAD_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-/;

/** Strips the decoration before a title (spinner glyphs, emoji, ...). */
export function stripDecoration(text) {
  return (text ?? "").replace(/^[^\p{L}\p{N}[(]+/u, "").trim();
}

const lastSegment = (path) => (path ?? "").replace(/\/+$/, "").split("/").pop();

/** From "title | model effort | Context N% used", keeps the title (Codex). */
function dropStatusParts(title) {
  return title
    .split(" | ")
    .filter((part) => !CONTEXT_PART.test(part) && !MODEL_PART.test(part) && !THREAD_ID.test(part))
    .join(" | ");
}

/** From "<app> - <name> - <folder>", keeps the name; "" if there is no name yet. */
function dropAppAndFolder(title, program) {
  const parts = title.split(" - ");
  if (parts.length < 2) return title;
  const head = parts[0].toLowerCase();
  const isApp = parts[0].length <= 3 || head === program?.name?.toLowerCase() || head === program?.key;
  if (!isApp) return title;
  return parts.length >= 3 ? parts.slice(1, -1).join(" - ") : "";
}

/** The terminal title when it names a conversation; "" when it is only a folder, path or program name. */
export function titleName(agent, cwd) {
  const program = agent.program;
  // A path is checked before decoration is stripped (the "~/" of "~/dev/app" would be stripped as a symbol).
  if (/^[~/]/.test((agent.title ?? "").trim())) return "";
  const name = dropAppAndFolder(dropStatusParts(stripDecoration(agent.title)), program).trim();
  if (!name) return "";
  const address = agent.address ?? "";
  const lower = name.toLowerCase();
  const says =
    name !== address &&
    name !== address.split("/").pop() &&
    !(cwd && name === lastSegment(cwd)) &&
    !/^[~/]/.test(name) &&
    !name.includes("@") &&
    lower !== program?.name?.toLowerCase() &&
    lower !== program?.key;
  return says ? name : "";
}

/** tab: the agent's tab (TabInfo) or none. cwd: that pane's current folder or none. */
export function agentName(agent, tab, cwd) {
  if (tab?.named && tab.name) return tab.name;
  return titleName(agent, cwd) || agent.program?.name || agent.app || agent.address;
}
