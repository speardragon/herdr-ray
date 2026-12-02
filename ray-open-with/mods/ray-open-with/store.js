// Saving the app list (shared "ray-open-with.apps") and adding an app: picking it, importing its icon.
// Adding runs osascript (app chooser), defaults (reads Info.plist) and sips
// (icon to PNG) on this computer; icons go in ray-open-with/icons under the Herdr home.

import { appHome, exec, shared, setShared } from "herdr";
import { DEFAULT_APPS, sanitizeApps, appNameFromPath, icnsFileName } from "./apps.js";

const KEY = "ray-open-with.apps";
const ICON_FOLDER = "ray-open-with/icons";
const ICON_SIDE = 128;
const CHOOSE_TIMEOUT_MS = 300_000;
const TOOL_TIMEOUT_MS = 30_000;

export function loadApps() {
  return sanitizeApps(shared(KEY)) ?? DEFAULT_APPS;
}

export function saveApps(apps) {
  setShared(KEY, apps);
}

export function resetApps() {
  setShared(KEY, null);
}

/** Deletes an icon file imported when adding an app (the mod folder's own files stay). */
export function deleteIcon(icon) {
  if (!icon?.startsWith(`${ICON_FOLDER}/`)) return;
  exec("rm", ["-f", `${appHome()}/${icon}`]).catch(() => null);
}

/** Picks an app in macOS's chooser. -> the .app path, null on cancel. */
async function chooseApp() {
  const script = 'POSIX path of (choose file with prompt "Choose an app to add" of type {"com.apple.application-bundle"} default location (path to applications folder))';
  const r = await exec("osascript", ["-e", "activate", "-e", script], { timeout: CHOOSE_TIMEOUT_MS });
  return r.code === 0 ? r.stdout.trim().replace(/\/+$/, "") || null : null;
}

/** Imports an app bundle's icon as a PNG. -> a path under the Herdr home, null if none. */
async function importIcon(appPath, key) {
  const info = await exec("defaults", ["read", `${appPath}/Contents/Info`, "CFBundleIconFile"], { timeout: TOOL_TIMEOUT_MS });
  const icns = info.code === 0 ? icnsFileName(info.stdout) : null;
  if (!icns) return null;
  const dir = `${appHome()}/${ICON_FOLDER}`;
  const file = `${key}-${Date.now()}.png`; // images are cached by path: a new name every time
  await exec("mkdir", ["-p", dir], { timeout: TOOL_TIMEOUT_MS });
  const r = await exec("sips", ["-s", "format", "png", "-Z", String(ICON_SIDE), `${appPath}/Contents/Resources/${icns}`, "--out", `${dir}/${file}`], { timeout: TOOL_TIMEOUT_MS });
  return r.code === 0 ? `${ICON_FOLDER}/${file}` : null;
}

/** Picks an app and builds its list entry. -> the entry, null on cancel; throws on failure. */
export async function pickApp() {
  const path = await chooseApp();
  if (!path) return null;
  const name = appNameFromPath(path);
  const key = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "app";
  const icon = await importIcon(path, key).catch(() => null);
  return { key: `${key}-${Date.now()}`, name, app: path, icon };
}
