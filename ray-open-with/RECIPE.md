# Ray Open With

A small dialog (`cmd-o`) that opens a path in the app you pick: the focused terminal's folder by default, or any path you type or choose with the system file picker.

![Ray Open With](preview.png)

## What you see

- A dialog, 460px wide: a header ("Open With..." and an "Esc" hint).
- A path field (36px, accent border while focused). Empty, it shows the focused terminal's folder as a dim placeholder. At its right edge, inside the field, a folder icon opens the system file picker; next to the field, a "Strip spaces" button.
- A line under it: `→` and the path that will be opened (the typed path, `~` expanded, a relative path taken from the terminal's folder).
- A list of apps (44px rows): a drag handle (⋮⋮), the app's icon (a letter tile when it has none), its name, a × to remove it, and its number 1–9.
- A footer: "+ Add app" and "Reset".

## How it behaves

- With the field empty, a digit key opens that numbered app on the default folder at once. After typing a path, use ↑/↓ and Enter, `cmd-1`…`cmd-9`, or a click.
- The folder icon calls `pickFiles()` and puts the chosen path in the field; cancelling leaves the field as it was. While the picker is open the icon turns accent-colored and clicking it again does nothing.
- Opening runs `open -a <app> <path>` on this computer and closes the dialog; a failure shows an error toast.
- Drag a handle to reorder the list; the order is kept.
- "+ Add app" opens macOS's app chooser, reads the app's icon from its bundle (`defaults` on `Info.plist`, `sips` to PNG, saved under `ray-open-with/icons` in the Herdr home) and appends it, or replaces the entry with the same app. × removes an entry and its imported icon. "Reset" brings back the defaults (Cursor, VS Code, Preview, as letter tiles).
- The list is stored as shared state `ray-open-with.apps`.

## Built from

- `mods/ray-open-with/main.js` (the view), `apps.js` (defaults and pure list functions), `path.js` (path math), `rows.js` (one app row), `store.js` (saving the list, adding an app), `folder.svg` (the field's icon), `mod.json` (`place: "none"`, an overlay 460px wide, focusable).
- Calls: `exec` (`open`, `osascript`, `defaults`, `sips`, `mkdir`, `rm`), `pickFiles`, `focused`, `home`, `appHome`, `props`, `closeOverlay`, `notify`, `nextCommand`, `shared`/`setShared`, `theme`.
- `keys.json`: the global `cmd-o` → `mod.open:ray-open-with`, and `cmd-1`…`cmd-9` while the dialog is open → `ray-open-with.open1`…`ray-open-with.open9`.

## Watch out

- macOS only: it needs `open`, `osascript`, `defaults` and `sips`.
- `cmd-o` may already be bound in your `keys.json`; this entry's `keys.json` replaces it.
- The default apps have no icon files: the pictures of apps belong to their makers, so they are imported from your own installed copy when you add one with "+ Add app".
- `pickFiles` picks files; a folder is opened by typing its path or with the default (the terminal's folder).
- Opening takes one path: the picker is single-select.

## Done when

- `cmd-o` opens the dialog, with the focused terminal's folder shown as the placeholder.
- Pressing `2` on an empty field opens that folder in the second app.
- The folder icon opens the system file picker, and the chosen path appears in the field and in the `→` line.
- A reordered or added app is still there after a restart.
