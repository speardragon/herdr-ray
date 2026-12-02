// Open With...: opens a path in the app you pick (cmd-o). With the field empty it
// opens where it was triggered (the focused terminal's folder), and a digit key
// opens that numbered app at once. After typing a path: ↑/↓ then Enter, cmd-digit
// (keys.json "mod:ray-open-with"), or a click. Esc closes.
// Drag the handle (⋮⋮) to reorder the list, "+ Add app" registers one, × removes it
// (shared "ray-open-with.apps"). Opening runs `open -a <app> <path>` on this computer.
// The folder icon in the field fills the path from the system file picker (pickFiles).

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { exec, focused, home, props, closeOverlay, theme, notify, nextCommand, pickFiles } from "herdr";
import { appIndexForDigit, moveItem, removeAt, upsertApp } from "./apps.js";
import { loadApps, saveApps, resetApps, deleteIcon, pickApp } from "./store.js";
import { removeWhitespace, resolveTarget } from "./path.js";
import { appRow, ROW_HEIGHT } from "./rows.js";

const OPEN_TIMEOUT_MS = 15_000;
const VISIBLE_ROWS = 6;
const PLACEHOLDER_OPACITY = 0.5; // the theme's dim is fairly bright: fade it more

export default class OpenWith extends View {
  init(_props, cx) {
    const defaultDir = focused()?.cwd || home();
    this.state = { defaultDir, text: "", selected: 0, inputFocused: true, done: false, dragging: null, over: null, adding: false };
    this.handle = cx.focus_handle();
    this.input = InputState.new({});
    this.input.on("change", (_e, cx) => { this.onChange(); cx.notify(); });
    this.input.on("submit", () => this.open(this.state.selected));
    this.input.on("focus", (_e, cx) => { this.patch({ inputFocused: true }); cx.notify(); });
    this.input.on("blur", (_e, cx) => { this.patch({ inputFocused: false }); cx.notify(); });
    this.input.focus();

    cx.spawn(async (cx) => {
      for (;;) {
        const command = await nextCommand();
        const pick = /^open([1-9])$/.exec(command);
        if (command === "focus") this.input.focus();
        else if (pick) this.open(Number(pick[1]) - 1);
        cx.notify();
      }
    });
  }

  patch(patch) {
    this.state = { ...this.state, ...patch };
  }

  setText(text) {
    this.patch({ text });
    if (this.input.value() !== text) this.input.set_value(text);
  }

  /** A lone digit in an empty field is an app number, not a path. */
  onChange() {
    const next = this.input.value();
    const index = this.state.text === "" ? appIndexForDigit(next, loadApps().length) : -1;
    if (index < 0) return this.patch({ text: next });
    this.setText("");
    this.open(index);
  }

  target() {
    return resolveTarget(this.state.text, this.state.defaultDir, home());
  }

  closeSelf() {
    const overlay = props()?.overlay;
    if (overlay) closeOverlay(overlay);
  }

  dismiss() {
    if (this.state.done) return;
    this.patch({ done: true });
    this.closeSelf();
  }

  open(index) {
    const app = loadApps()[index];
    if (!app || this.state.done) return;
    const path = this.target();
    this.patch({ done: true, selected: index });
    this.closeSelf();
    const failed = (reason) => notify({ title: `Could not open with ${app.name}`, body: `${path}\n${reason}`, level: "error" });
    exec("open", ["-a", app.app, path], { timeout: OPEN_TIMEOUT_MS })
      .then((r) => { if (r.code !== 0) failed((r.stderr || r.stdout).trim().split("\n")[0] || `open exited with code ${r.code}`); })
      .catch((error) => failed(String(error?.message ?? error)));
  }

  move(by) {
    const n = loadApps().length;
    if (n) this.patch({ selected: (this.state.selected + by + n) % n });
  }

  // Reordering: press the handle to start, release over another row to move it there.
  dragStart(index) {
    this.patch({ dragging: index, over: index });
  }

  dragOver(index, cx) {
    if (this.state.dragging === null || this.state.over === index) return;
    this.patch({ over: index });
    cx.notify();
  }

  drop(index, cx) {
    const from = this.state.dragging;
    if (from === null) return;
    cx.stop_propagation();
    this.patch({ dragging: null, over: null, selected: index });
    if (from !== index) saveApps(moveItem(loadApps(), from, index));
    cx.notify();
  }

  cancelDrag(cx) {
    if (this.state.dragging === null) return;
    this.patch({ dragging: null, over: null });
    cx.notify();
  }

  remove(index) {
    const apps = loadApps();
    const gone = apps[index];
    if (!gone) return;
    const rest = removeAt(apps, index);
    saveApps(rest);
    deleteIcon(gone.icon);
    this.patch({ selected: Math.max(0, Math.min(this.state.selected, rest.length - 1)) });
  }

  add(cx) {
    if (this.state.adding) return;
    this.patch({ adding: true });
    cx.spawn(async (cx) => {
      try {
        const entry = await pickApp();
        if (entry) {
          const before = loadApps();
          const replaced = before.find((a) => a.app === entry.app);
          const after = upsertApp(before, entry);
          saveApps(after);
          if (replaced) deleteIcon(replaced.icon);
          this.patch({ selected: after.findIndex((a) => a.app === entry.app) });
        }
      } catch (error) {
        notify({ title: "Could not add the app", body: String(error?.message ?? error), level: "error" });
      }
      this.patch({ adding: false });
      this.input.focus();
      cx.notify();
    });
  }

  // System file picker: fills the field with the chosen path (cancel leaves it).
  pick(cx) {
    if (this.state.picking) return;
    this.patch({ picking: true });
    cx.spawn(async (cx) => {
      try {
        const paths = await pickFiles({ prompt: "Select" });
        if (paths?.[0]) this.setText(paths[0]);
      } catch (error) {
        notify({ title: "Could not pick a file", body: String(error?.message ?? error), level: "error" });
      }
      this.patch({ picking: false });
      this.input.focus();
      cx.notify();
    });
  }

  reset() {
    loadApps().forEach((a) => deleteIcon(a.icon));
    resetApps();
    this.patch({ selected: 0 });
  }

  onKey(event, cx) {
    if (event.key === "escape") {
      if (this.state.dragging !== null) this.cancelDrag(cx);
      else this.dismiss();
    } else if (event.key === "down") this.move(1);
    else if (event.key === "up") this.move(-1);
    else if (event.key === "enter" && !this.state.inputFocused) this.open(this.state.selected);
    else return;
    cx.stop_propagation();
    cx.notify();
  }

  footerButton(id, label, t, action) {
    return h_flex().id(id).h(28).px(10).flex_none().items_center().rounded(7).text_size(12).text_color(t.muted).cursor_pointer()
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click(action)
      .child(label);
  }

  render(_cx) {
    const t = theme();
    const { text, inputFocused, adding, picking, defaultDir } = this.state;
    const apps = loadApps();
    const on = {
      open: (index) => this.open(index),
      remove: (index, cx) => { this.remove(index); cx.notify(); },
      dragStart: (index, cx) => { this.dragStart(index); cx.notify(); },
      dragOver: (index, cx) => this.dragOver(index, cx),
      drop: (index, cx) => this.drop(index, cx),
    };
    return v_flex().id("ray-open-with").track_focus(this.handle).on_key_down((event, cx) => this.onKey(event, cx))
      .on_mouse_up("left", (_e, cx) => this.cancelDrag(cx))
      .w_full().p(16).bg(t.popover).text_color(t.foreground)
      .child(h_flex().items_center()
        .child(div().flex_1().text_size(15).font_semibold().child("Open With..."))
        .child(div().text_size(11).text_color(t.dim).child("Esc")))
      .child(h_flex().pt(12).gap(8).items_center()
        // The placeholder is drawn by hand: Input's can't be colored.
        // Dim text sits behind the field, which has no background and lies on top.
        .child(h_flex().relative().flex_1().min_w(0).h(36).rounded(9).border_1()
          .border_color(inputFocused ? t.accent : t.input).bg(t.background).text_size(12.8)
          .when(!text, (el) => el.child(h_flex().absolute().left(0).right(34).top(0).bottom(0).px(10).items_center()
            .child(div().min_w(0).truncate().text_color(t.dim).opacity(PLACEHOLDER_OPACITY).child(defaultDir))))
          .child(Input.new(this.input).flex_1().min_w(0).h_full().px(10).text_color(t.foreground))
          .child(h_flex().id("ow-pick").size(28).mr(4).flex_none().items_center().justify_center().rounded(7).cursor_pointer()
            .hover((s) => s.bg(t.hover))
            .tooltip("Choose a file")
            .on_click((_e, cx) => this.pick(cx))
            .child(svg("mods/ray-open-with/folder.svg").size(15).flex_none().text_color(picking ? t.accent : t.muted))))
        .child(h_flex().id("ow-strip").h(36).px(12).flex_none().items_center().rounded(9).border_1().border_color(t.input)
          .bg(t.raised).text_size(12.5).font_medium().cursor_pointer()
          .text_color(/\s/.test(text) ? t.foreground : t.dim)
          .hover((s) => s.opacity(0.88))
          .on_click((_e, cx) => { this.setText(removeWhitespace(this.input.value())); this.input.focus(); cx.notify(); })
          .child("Strip spaces")))
      .child(div().pt(6).pb(10).truncate().text_size(11.5).text_color(t.dim).child(`→ ${this.target()}`))
      .child(v_flex().id("ow-list").gap(2).max_h(VISIBLE_ROWS * (ROW_HEIGHT + 2)).overflow_y_scrollbar()
        .when(!apps.length, (el) => el.child(div().p(10).text_size(12.5).text_color(t.muted).child("No apps added")))
        .children(apps.map((app, index) => appRow(app, index, this.state, on, t))))
      .child(h_flex().pt(8).gap(4).items_center()
        .child(this.footerButton("ow-add", adding ? "Choosing an app…" : "+ Add app", t, (_e, cx) => this.add(cx)))
        .child(div().flex_1())
        .child(this.footerButton("ow-reset", "Reset", t, (_e, cx) => { this.reset(); cx.notify(); })));
  }
}
