// black-sun's brand bar at the top of the sidebar: Herdr's `workspace-chrome` with the layout's
// own name in place of Herdr's name and icon (no icon: the name alone). No search button (⌘P opens search), which leaves the name more room; the sidebar toggle is as it was.
import { View, div, image, svg } from "gpui-kit";
import { ts } from "./textsize.js";
import { h_flex, v_flex } from "gpui-base";
import { theme, run, props, window, shared, setShared, updates, layout, settings, exec, focused, checking, nextCommand } from "herdr";
import { due, idleSeconds } from "./saver-watch.js";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// The layout's name as two words (a gap of three cells between them) in block letters (figlet's "pagga" font without its dotted
// ground), colored left to right from the sun's violet halo to hot pink.
const ART = [
  "█▀▄ █   █▀█ █▀▀ █ █   █▀▀ █ █ █▀█",
  "█▀▄ █   █▀█ █   █▀▄   ▀▀█ █ █ █ █",
  "▀▀  ▀▀▀ ▀ ▀ ▀▀▀ ▀ ▀   ▀▀▀ ▀▀▀ ▀ ▀",
];
const COLS = Math.max(...ART.map((l) => l.length));
const FROM = [0x70, 0x64, 0xce], TO = [0xea, 0x4c, 0x8c]; // violet to hot pink
// Under Black Sun TUI (black-sun-settings' theme in the terminal's own colors) the name goes
// from the terminal's violet to its pink instead (ANSI 5 to 1), as the rest of the window does.
const rgbOf = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const ends = (t) => (settings()?.theme === "black-sun-tui" && t?.ansi5 && t?.ansi1 ? [rgbOf(t.ansi5), rgbOf(t.ansi1)] : [FROM, TO]);
const hex = (n) => Math.round(n).toString(16).padStart(2, "0");
const gradient = ([from, to], f) => "#" + from.map((v, j) => hex(v + (to[j] - v) * f)).join("");
// A monospace glyph is about 0.6em wide: the art is as big as the room left in the row allows,
// and no taller than the bar. Line height 1, so one line's blocks meet the next's.
function artName(font, room, t) {
  const pair = ends(t);
  // 0.8: a little smaller than the room allows, so the name sits calmly in the bar.
  const size = Math.max(4, 0.8 * Math.min(12, room / (COLS * 0.6), 40 / ART.length));
  const cell = size * 0.6;
  // pt(4): the font's blocks sit high in their line, so this centers the name in the bar.
  return v_flex().flex_none().pt(4).font_family(font).text_size(size).line_height(`${size.toFixed(2)}px`)
    .children(ART.map((line) => h_flex().flex_none()
      .children([...line.padEnd(COLS)].map((ch, c) => div().w(cell).flex_none()
        .text_color(gradient(pair, c / (COLS - 1)))
        .child(ch === " " ? " " : ch)))));
}

// The sidebar's rail goes by its width, not a flag: dragging its edge narrows it too.
const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

// To the rail (on macOS wide enough for the traffic lights), or back to the width it had.
function toggleSidebar() {
  const width = find(layout(), "sidebar")?.size?.px;
  if (!narrow()) setShared("sidebar.width", width);
  // Mods edited before the rail went by width still read the flag.
  setShared("sidebar.collapsed", !narrow());
  run("layout.resize", { id: "sidebar", px: narrow() ? (shared("sidebar.width") ?? 268) : window()?.platform === "macos" ? 76 : 44 });
}

function findNode(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) { const f = findNode(child, id); if (f) return f; }
  return null;
}

export default class WorkspaceChrome extends View {
  // The screensaver's watch (saver-watch.js), in the brand bar only (not the footer's copy): when
  // it is on in black-sun's settings and macOS has seen nothing typed, clicked or moved for that
  // long, the work area's tab bar and panes are hidden and the layout's `saver` block is shown
  // (black-sun-saver, which wakes on a click or a key). Also on the settings' Preview (shared
  // "black-sun.saver" = { at }) and the command black-sun-brand.saver.
  init(_props, cx) {
    if (props()?.footer || checking()) return;
    const node = () => layout()?.id && findNode(layout(), "saver");
    const start = () => {
      const n = node();
      if (!n || !n.hidden) return;
      setShared("black-sun.saver", { at: Date.now(), back: focused()?.pane ?? null });
      this.saverAsked = Date.now();
      for (const id of ["top", "work-body"]) run("layout.hide", { id });
      run("layout.show", { id: "saver" });
    };
    this.saverAsked = shared("black-sun.saver")?.at ?? 0;
    cx.spawn(async () => { for (;;) { if ((await nextCommand()) === "saver") start(); } });
    let tick = 0, asking = false;
    cx.timer.every(1000, (cx) => {
      const req = shared("black-sun.saver");
      if (req?.at > this.saverAsked) { this.saverAsked = req.at; if (req.preview) start(); return; }
      if (asking || ++tick % 5 || shared("black-sun.settings")?.saver === false || !node()?.hidden) return;
      asking = true;
      cx.spawn(async () => {
        try {
          const r = await exec("ioreg", ["-c", "IOHIDSystem", "-d", "4"], { timeout: 4000 });
          if (r.code === 0 && due(shared("black-sun.settings"), idleSeconds(r.stdout))) start();
        } catch {}
        asking = false;
      });
    });
  }

  button(id, label, action) {
    const t = theme();
    return div().id(id).size(26).flex_none().flex().items_center().justify_center().rounded(6).text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action).child(label);
  }
  render() {
    const t = theme();
    const collapsed = narrow();
    if (props()?.footer) {
      const row = (id, icon, label, dim, action) => h_flex().id(id).h(28).px(8).gap(9).items_center().rounded(8)
        .when(collapsed, el => el.relative().w(32).px(0).justify_center().tooltip(label))
        .text_color(dim ? t.dim : t.muted).hover(s => s.bg(t.hover).text_color(t.foreground)).cursor_pointer()
        .on_click(action).child(svg(`mods/black-sun-brand/${icon}.svg`).size(14))
        .when(!collapsed, el => el.child(label));
      const ready = div().size(6).rounded_full().bg(t.accent);
      return v_flex().size_full().bg(t.chrome).px(8).pt(4).pb(8).text_size(ts(13))
        .when(collapsed, el => el.px(0).items_center())
        .child(row("settings", "settings", "Settings", false, () => run("app.settings"))
          .when(Boolean(updates().app.ready), el => el.child(collapsed ? ready.absolute().top(5).right(6) : ready)))
        .child(row("machine", "plus", "Add machine", true, () => run("mod.open", { name: "machine-add" })));
    }
    const lights = window()?.platform === "macos" && !window()?.fullscreen && !collapsed;
    // Room for the art: the sidebar less the padding, the toggle button and the gaps.
    const room = (find(layout(), "sidebar")?.size?.px ?? 268) - (lights ? 76 : 14) - 10 - 26 - 4 - 4;
    return h_flex().size_full().bg(t.chrome).pl(collapsed ? 6 : 14).pr(10).gap(4).items_center().text_size(ts(13.5))
      .when(lights, el => el.pl(76))
      .when(!collapsed, el => el.child(h_flex().flex_1().min_w(0).gap(6).items_center().overflow_hidden()
        // The layout's name, in the terminals' own font.
        .child(artName(settings().font_family ?? "JetBrains Mono", room, t))))
      // On the macOS rail the traffic lights fill the row; the agents list's » unfolds it.
      .when(!(collapsed && window()?.platform === "macos"), el => el.child(this.button("sidebar-toggle", svg("mods/black-sun-brand/sidebar.svg").size(15), toggleSidebar)));
  }
}
