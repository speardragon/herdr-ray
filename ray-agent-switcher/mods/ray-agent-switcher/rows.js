// Drawing one line at a time: the space header and the agent row.

import { div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { HEADER_HEIGHT, ROW_HEIGHT } from "./order.js";

const SPINNER = "mods/workspace-chrome/spinner.svg";
const FALLBACK_ICON = "icons/shell.svg";
const ICON_SIZE = 15;
const SPIN_MS = 900;

function programIcon(program, t) {
  const icon = program?.icon;
  if (icon && !program.tint) return image(icon).w(ICON_SIZE).h(ICON_SIZE).flex_none();
  return svg(icon ?? FALLBACK_ICON).size(ICON_SIZE).flex_none().text_color(t.foreground);
}

function statusMark(status, t) {
  if (status === "working") return svg(SPINNER).size(12).flex_none().text_color(t.working).spin(SPIN_MS);
  const color = { blocked: t.blocked, done: t.done, idle: t.idle }[status] ?? t.unknown;
  return div().size(7).flex_none().rounded(4).bg(color);
}

const LOGO_SIZE = 16;

/** A space's logo: the picked image or emoji, else the name's first letter on the space's color (as in the sidebar). */
function spaceAvatar({ logo, initial, color }) {
  const radius = Math.round(LOGO_SIZE * 0.28);
  if (logo?.image) return image(logo.image).size(LOGO_SIZE).flex_none().rounded(radius);
  const box = h_flex().size(LOGO_SIZE).flex_none().rounded(radius).items_center().justify_center();
  if (logo?.emoji) return box.text_size(Math.round(LOGO_SIZE * 0.83)).child(div().child(logo.emoji));
  return box.bg(color).text_size(Math.round(LOGO_SIZE * 0.67)).font_bold().text_color("#ffffff").child(initial);
}

/** The space header: logo, space name, agent count. */
export function spaceHeader({ id, label, color, logo, initial, count }, t) {
  return h_flex().id(`sw-space-${id}`).h(HEADER_HEIGHT).flex_none().px(8).gap(8).items_center()
    .child(spaceAvatar({ logo, initial, color }))
    .child(div().flex_1().min_w(0).truncate().text_size(11.5).font_semibold().text_color(t.muted).child(label))
    .child(div().flex_none().text_size(11).text_color(t.dim).child(String(count)));
}

/** The agent row: program icon, name, status. */
export function agentRow({ agent, name, selected, onPick }, t) {
  return h_flex().id(`sw-agent-${agent.address}`).h(ROW_HEIGHT).flex_none().pl(32).pr(10).gap(10).items_center().rounded(7)
    .when(selected, (el) => el.bg(t.selected))
    .when(!selected, (el) => el.hover((s) => s.bg(t.hover)))
    .on_click((_event, cx) => onPick(cx))
    .child(programIcon(agent.program, t))
    .child(div().flex_1().min_w(0).truncate().text_color(t.foreground).child(name))
    .child(h_flex().w(12).flex_none().justify_center().child(statusMark(agent.status, t)));
}
