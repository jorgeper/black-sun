// black-sun's tab bar: Herdr's `tabs`, with each tab drawn as a tab is in black-sun's grid view
// (the side-by-side mod): square corners, its space's tag as a small square, and behind it
// (fade.js, as on an agent's sidebar row) the shown tab fading from its space's tag color into
// the highlight color, and what its agent is doing glowing in from the right, pulsing while it
// works (then no spinner or status dot). Each of those is a setting (shared "black-sun.settings").
import { View, div, svg, image } from "gpui-kit";
import { ts } from "./textsize.js";
import { h_flex, ScrollHandle } from "gpui-base";
import { spaces, panes, run, openOverlay, theme, window, shared, layout, settings } from "herdr";
import { layers, glowing } from "./fade.js";

// A space's tag color (black-sun's space tags), or null.
function tagColor(space) {
  const tags = shared("black-sun.tags");
  const id = tags?.spaces?.[space];
  return (Array.isArray(tags?.tags) ? tags.tags : []).find((x) => x.id === id)?.color ?? null;
}

// black-sun's highlight color (black-sun-settings, "Highlight color"): what marks the shown tab.
// null when it is None (black-sun-settings): no highlight color, plain borders, the neutral tint.
function highlight() {
  const c = shared("black-sun.settings")?.highlight;
  if (c === null) return null;
  return /^#[0-9a-f]{6}$/i.test(c) ? c : "#8b7cf6";
}

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

export default class Tabs extends View {
  init() {
    this.pressed = null;
    this.scroll = ScrollHandle.new();
    this.panels = JSON.parse(localStorage.getItem("panels") ?? "{}");
  }

  // The side panel is remembered per space: switching shows that space's choice
  // (closed if it never had one), and opening or closing it records it.
  syncPanel(space, panel, body, enabled) {
    if (!space || !panel) return;
    const now = panel.hidden ? null : body?.active ?? null;
    if (space.id !== this.space) {
      const first = this.space === undefined;
      this.space = space.id; this.pending = null;
      if (!(first && !(space.id in this.panels))) {
        const stored = this.panels[space.id] ?? null, want = enabled.includes(stored) ? stored : null;
        if (want !== now) {
          this.pending = { want, until: Date.now() + 1000 };
          if (want) { run("layout.select", { stack: "panel-body", child: want }); run("layout.show", { id: "panel" }); }
          else run("layout.hide", { id: "panel" });
          return;
        }
      }
    }
    // Until the restore lands (or something else won), the old state isn't a choice.
    if (this.pending) {
      if (this.pending.want !== now && Date.now() < this.pending.until) return;
      this.pending = null;
    }
    if (this.panels[space.id] === now) return;
    this.panels[space.id] = now;
    localStorage.setItem("panels", JSON.stringify(this.panels));
  }

  render() {
    const t = theme();
    const space = spaces().find(p => p.active);
    // A space's placeholder tab (spaces-tree's empty.js, shared "black-sun.empty") isn't listed.
    const kept = shared("black-sun.empty")?.[space?.id]?.tab;
    const shown = (space?.tabs ?? []).filter(tab => tab.id !== kept);
    const active = shown.findIndex(tab => tab.active);
    const selected = shown[active]?.id;
    if (selected !== this.selected || active !== this.selectedIndex) {
      this.selected = selected;
      this.selectedIndex = active;
      if (active >= 0) this.scroll.scroll_to_item(active);
    }
    const stop = (_e, cx) => cx.stop_propagation();
    const button = (id, label, action) => div().id(id).size(26).flex_none().flex().items_center().justify_center().rounded(6).text_color(t.dim).hover(s => s.bg(t.hover).text_color(t.foreground))
      .on_mouse_down("left", stop).on_click(action).child(label);
    const hl = highlight(), tag = tagColor(space?.id), opts = shared("black-sun.settings");
    const item = (c, i) => {
      const program = panes().find(p => p.tab === c.id && p.program?.agent)?.program ?? panes().find(p => p.tab === c.id)?.program;
      const name = /^tb\d+$/.test(c.name) ? program?.name ?? "Terminal" : c.name;
      const on = c.active;
      const faded = on && !!tag && opts?.fade === true;
      const marks = !glowing(opts);
      const behind = layers({ focused: on, tag, highlight: hl ?? t.muted, status: c.status, opts }).map((l) => {
        const el = h_flex().absolute().left(0).right(0).top(0).bottom(0).children(l.slices.map((x) => div().flex_basis(0).flex_grow(x.grow).min_w(0).h_full().bg(x.color)));
        return l.loop ? el.loop("opacity", l.loop) : el;
      });
      return h_flex().id(`tab-${c.id}`).relative().overflow_hidden().h(28).px(10).gap(7).items_center().flex_none().text_size(ts(12.8))
        // A rename or status dot on this or an earlier tab can push the active one out.
        .when(i <= active, el => el.on_size_change((_size, cx) => { this.scroll.scroll_to_item(active); cx.notify(); }))
        .border(1).border_color(t.chrome).bg(on && !faded ? (hl ? hl + "38" : t.selected) : t.chrome).text_color(on ? t.foreground : t.muted)
        .children(behind)
        .when(!on, el => el.hover(s => s.bg(t.hover)))
        .on_mouse_down("left", (e, cx) => { cx.stop_propagation(); this.pressed = i; if (e.click_count === 2) openOverlay({ mod: "black-sun-rename", kind: "dialog", width: 420, height: 214, props: { kind: "tab", id: c.id, value: /^tb\d+$/.test(c.name) || c.name === "<new>" ? "" : c.name } }); })
        .on_mouse_up("left", () => {
          const from = this.pressed; this.pressed = null;
          if (from !== null && from !== i) run("tab.move", { id: shown[from].id, index: space.tabs.findIndex(x => x.id === c.id) + 1 });
          else run("tab.select", { id: c.id });
        })
        .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "tab", target: { id: c.id, space: space.id } } }); })
        // The space's tag as a small square: a setting (black-sun-settings, "Tag squares"), off unless turned on.
        .when(opts?.tagSquares === true, el => el.child(div().size(8).flex_none().rounded(3).when(!!tag, el => el.bg(tag)).when(!tag, el => el.border(1).border_color(t.dim + "88"))))
        .when(Boolean(program?.icon), el => el.child(program.tint ? svg(program.icon).size(14).text_color(t.muted) : image(program.icon).size(14)))
        .child(div().max_w(170).truncate().child(c.zoomed ? `${name} Z` : name))
        // What its agent is doing, as a character (as on its sidebar row): working dims and brightens.
        // Working is animated (braille dots going around, natively); waiting for you is the same
        // dots in the theme's red; done is a check mark that glints now and then.
        .when(marks && c.status === "working", el => el.child(div().w(16).flex_none().flex().justify_center().text_size(ts(15)).font_bold().text_color(t.working).frames(["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"], 90)))
        .when(marks && c.status === "blocked", el => el.child(div().w(16).flex_none().flex().justify_center().text_size(ts(15)).font_bold().text_color(t.ansi1 ?? t.blocked).frames(["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"], 90)))
        .when(marks && c.status === "done", el => el.child(div().w(16).flex_none().flex().justify_center().text_size(ts(15)).font_bold().text_color(t.done).frames([...Array(14).fill("✓"), "✦", "✧", "✦"], 160)))
        .when(c.active, el => el.child(div().id(`close-${c.id}`).text_color(t.dim).on_mouse_down("left", stop).on_click((_e, cx) => { cx.stop_propagation(); run("tab.close", { id: c.id }); }).child(svg("mods/pane/close.svg").size(12))));
    };
    const root = layout(), sidebar = find(root, "sidebar"), w = window();
    // Old saved rails and a dragged-narrow sidebar can be smaller than the window buttons.
    const lightsPadding = w?.platform === "macos" && w.titlebar === "none" && !w.fullscreen && root?.traffic_lights
      ? Math.max(10, (root.traffic_lights[0] + 64) / settings().zoom - (sidebar?.hidden ? 0 : sidebar?.size?.px ?? 0))
      : 10;
    const panel = find(root, "panel"), body = find(root, "panel-body");
    const enabled = shared("workspace.panels") ?? ["files", "changes"];
    this.syncPanel(space, panel, body, enabled);
    const panelButton = (id, label, icon) => {
      const on = panel && !panel.hidden && body?.active === id;
      return h_flex().id(`panel-${id}`).h(28).px(10).gap(7).flex_none().items_center()
        .text_size(ts(12)).bg(on ? (hl ? hl + "38" : t.selected) : t.chrome).text_color(on ? t.foreground : t.muted)
        .when(!on, el => el.hover(s => s.bg(t.hover))).on_mouse_down("left", stop)
        .on_click(() => {
          if (on) run("layout.hide", { id: "panel" });
          else { run("layout.select", { stack: "panel-body", child: id }); run("layout.show", { id: "panel" }); }
        }).child(svg(icon).size(14)).child(label);
    };
    // The bar is 37 high and its boxes 28, at its bottom: 9 above them, and the gap between the bar and
    // the pane below, so a tab has the same room over and under it.
    return h_flex().size_full().min_w(0).px(10).pl(lightsPadding).pt(9).gap(3).items_center().bg(t.chrome)
      .on_mouse_up("left", () => { this.pressed = null; })
      .on_scroll_wheel(e => { if (Math.abs(e.delta.y) >= 1) run(e.delta.y > 0 ? "tab.prev" : "tab.next"); })
      .child(h_flex().id("tab-scroll").flex_1().min_w(0).h_full().items_center().gap(3).overflow_x_scrollbar().track_scroll(this.scroll)
        .on_size_change((_size, cx) => { if (active >= 0) { this.scroll.scroll_to_item(active); cx.notify(); } })
        .children(shown.map(item)))
      .child(button("tab-new", "+", () => openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 })))
      .when(enabled.includes("files"), el => el.child(panelButton("files", "Files", "mods/files/file.svg")))
      .when(enabled.includes("changes"), el => el.child(panelButton("changes", "Changes", "mods/changes/changes.svg")))
      .when(w?.buttons, el => el.child(button("minimize", w.platform === "windows" ? svg("mods/black-sun-tabs/win-min.svg").size(16) : "−", () => run("window.minimize")))
        .child(button("maximize", w.platform === "windows" ? svg(`mods/black-sun-tabs/${w.maximized ? "win-restore" : "win-max"}.svg`).size(16) : "□", () => run("window.maximize")))
        .child(button("close-window", w.platform === "windows" ? svg("mods/black-sun-tabs/win-close.svg").size(16) : svg("mods/pane/close.svg").size(13), () => run("window.close"))));
  }
}
