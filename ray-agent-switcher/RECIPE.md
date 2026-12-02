# Ray Agent Switcher

A `ctrl-tab` switcher for agents, in the style of an app switcher: hold Ctrl, tap Tab to walk through your agents (most recently used first), let go to jump to the one you stopped on.

![Ray Agent Switcher](preview.png)

## What you see

- A dialog, 460px wide and 420px tall, with a 6px padding and the popup background.
- The agents of every space and every connected machine, grouped by space. A space header (26px) shows its logo (the picked image or emoji, else the first letter of its name on the space's color, like the sidebar), its name (with " · machine" on another machine) and its agent count. Under it, one row per agent (34px, indented): the program's icon, the agent's name, and a status mark at the right (a spinner while working, otherwise a dot: blocked, done, idle).
- The selected row has the theme's selected background; others get the hover background.
- "No agents running" when there are none.
- A long list scrolls only as much as it needs to keep the selected row in view.

## How it behaves

- Spaces are ordered by recent use, and so are the agents in each space. It opens with the agent you were in *before* the current one selected (the most recent one, if you are not in an agent).
- `ctrl-tab` or `ctrl-shift-tab` opens it. While it is open, `ctrl-tab` moves down the list and `ctrl-shift-tab` moves up (wrapping around). Letting go of Ctrl (or Cmd) switches to the selected agent: it selects the agent's space if needed, then focuses the agent.
- ↑/↓ and Tab/Shift+Tab (without Ctrl) also move; Enter or a click switches; Esc closes without switching.
- When opened by a key it counts as held, so releasing Ctrl without pressing anything else switches to the previous agent: a quick `ctrl-tab` toggles between your last two agents.
- The recent order is kept as shared state `ray-agent-switcher.recent`, and an agent that is gone drops out of it.
- The names: the tab's own name if you gave it one, else the terminal's title cleaned of spinner glyphs, status parts ("| model effort | Context N% used") and a leading app name or folder; if nothing meaningful is left, the program's name.

## Built from

- `mods/ray-agent-switcher/main.js` (the view), `order.js` (recent order, grouping, moving, the visible span: pure), `agent-name.js` (the name rules: pure), `world.js` (reads Herdr's state, keeps the recent list), `rows.js` (the header and the row), `mod.json` (`place: "none"`, a 460×420 overlay, focusable).
- Calls: `agents()`, `spaces()`, `panes()`, `focused()`, `run()` (`space.select`, `agent.focus`), `props`, `closeOverlay`, `theme`, `nextCommand`, `shared`/`setShared`, and the view's `on_modifiers_changed`.
- `keys.json`: the global `ctrl-tab` and `ctrl-shift-tab` → `mod.open:ray-agent-switcher`, and the same keys while the dialog is open → `ray-agent-switcher.next` / `.prev`.
- It reads `space.colors` and `space.logos`, which Ray Sidebar writes; it never writes them. The spinner comes from Herdr's shipped `workspace-chrome` mod (`mods/workspace-chrome/spinner.svg`).

## Watch out

- `ctrl-tab` and `ctrl-shift-tab` may already be bound in your `keys.json`; this entry's `keys.json` replaces them.
- Without Ray Sidebar installed, spaces have no logos or picked colors: each shows its first letter on the default teal.
- The list is fixed when the dialog opens (an agent that starts later isn't added), though a finished one drops out and statuses stay live.

## Done when

- `ctrl-tab` opens the dialog with your previous agent selected; releasing Ctrl switches to it.
- Holding Ctrl and pressing Tab again moves down the list; Shift+Tab moves up.
- Agents are grouped under their spaces, both ordered by recent use.
- A switch to an agent in another space brings that space forward.
