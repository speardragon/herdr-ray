// The app list's defaults, and pure functions over it (they return new values).
// An entry: { key, name, app, icon } — `app` is an app name or .app path for macOS
// `open -a`; `icon` is a path under the Herdr home (~/.config/herdr-app), or null
// (a letter tile). "+ Add app" imports an app's own icon; the defaults have none.

export const DEFAULT_APPS = [
  { key: "cursor", name: "Cursor", app: "Cursor", icon: null },
  { key: "vscode", name: "VS Code", app: "Visual Studio Code", icon: null },
  { key: "preview", name: "Preview", app: "Preview", icon: null },
];

const MAX_DIGIT = 9;

/** Keeps the usable entries of a stored value; null when it isn't an array (use the defaults). */
export function sanitizeApps(value) {
  if (!Array.isArray(value)) return null;
  return value
    .filter((a) => a && typeof a.key === "string" && typeof a.name === "string" && typeof a.app === "string")
    .map((a) => ({ key: a.key, name: a.name, app: a.app, icon: typeof a.icon === "string" ? a.icon : null }));
}

/** The index a digit key ("1".."9") points at, or -1. */
export function appIndexForDigit(text, count) {
  if (!/^[1-9]$/.test(text)) return -1;
  const index = Number(text) - 1;
  return index < Math.min(count, MAX_DIGIT) ? index : -1;
}

/** A new list with the item at `from` moved to `to`. */
export function moveItem(list, from, to) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const rest = list.filter((_, i) => i !== from);
  return [...rest.slice(0, to), list[from], ...rest.slice(to)];
}

export function removeAt(list, index) {
  return list.filter((_, i) => i !== index);
}

/** A new list: replaces the entry with the same `app`, else appends. */
export function upsertApp(list, entry) {
  return list.some((a) => a.app === entry.app)
    ? list.map((a) => (a.app === entry.app ? entry : a))
    : [...list, entry];
}

/** "/Applications/Google Chrome.app/" → "Google Chrome" */
export function appNameFromPath(path) {
  return (path ?? "").replace(/\/+$/, "").split("/").pop().replace(/\.app$/i, "");
}

/** The icon file inside a bundle: Info.plist's CFBundleIconFile ("Code" or "Code.icns"). */
export function icnsFileName(iconFile) {
  const name = (iconFile ?? "").trim();
  if (!name) return null;
  return /\.icns$/i.test(name) ? name : `${name}.icns`;
}
