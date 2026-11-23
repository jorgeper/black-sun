// The sidebar's Spaces | Agents switch. black-sun's layout puts spaces-tree and agents-list in
// one stack ("lists") that shows one of them; each draws this switch in its header in place of
// its title. spaces-tree and agents-list carry the same copy of this file.
import { div, svg } from "gpui-kit";
import { ts } from "./textsize.js";
import { h_flex } from "gpui-base";
import { layout, run } from "herdr";

export const STACK = "lists";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// Whether this layout has the stack (other layouts show both lists, each with its own title).
export const inStack = () => find(layout(), STACK)?.type === "stack";

const pick = (id) => run("layout.select", { stack: STACK, child: id });
const LABEL = { spaces: "Spaces", agents: "Agents" };

// `current` is "spaces" or "agents". On the rail: one icon button for the other list.
export function viewSwitch(t, current, rail) {
  const other = current === "spaces" ? "agents" : "spaces";
  if (rail) {
    return div().id("view-switch").size(26).flex_none().flex().items_center().justify_center().rounded(6)
      .text_color(t.dim).cursor_pointer()
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip(`Show ${LABEL[other]}`)
      .on_click(() => pick(other))
      .child(svg(`mods/workspace-chrome/${other === "spaces" ? "layers" : "terminal"}.svg`).size(13));
  }
  const tab = (id) => div().id(`view-${id}`).h(22).px(8).flex().items_center().rounded(6)
    .text_size(ts(11.5)).font_medium()
    .when(id === current, (el) => el.bg(t.hover).text_color(t.foreground))
    .when(id !== current, (el) => el.text_color(t.dim).cursor_pointer()
      .hover((s) => s.text_color(t.foreground))
      .tooltip(`Show ${LABEL[id]}`)
      .on_click(() => pick(id)))
    .child(LABEL[id]);
  return h_flex().ml(-8).gap(2).items_center().child(tab("spaces")).child(tab("agents"));
}
