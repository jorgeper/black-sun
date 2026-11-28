// black-sun's screensaver: a block of the layout's `work` column, hidden until black-sun-brand
// (saver-watch.js: nothing typed, clicked or moved for some minutes) hides the tab bar and the
// panes and shows it. It draws the selected donut or koi pond in characters. A click on it or any
// key wakes: the work area comes back and the pane that had the keyboard (shared
// "black-sun.saver".back) has it again.
import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { run, layout, theme, shared, checking } from "herdr";
import { frame, colors } from "./donut.js";
import { createKoi, colors as koiColors } from "./koi.js";

const HIDE = ["top", "work-body"]; // what the screensaver takes the place of
function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) { const f = find(child, id); if (f) return f; }
  return null;
}

export default class Saver extends View {
  init(_props, cx) {
    this.size = null;
    this.koi = createKoi();
    this.shown = false;
    this.started = Date.now();
    this.frames = 0;
    this.handle = cx.focus_handle();
    if (checking()) return;
    // Koi target 25 frames per second; the donut keeps its original cadence. The first key
    // wakes instead of typing somewhere unseen.
    cx.timer.every(40, (cx) => {
      const node = find(layout(), "saver"), shown = !!node && !node.hidden;
      if (shown && !this.shown) { this.started = Date.now(); this.frames = 0; this.koi = createKoi(); }
      this.shown = shown;
      if (!shown) return;
      const now = Date.now();
      const interval = shared("black-sun.settings")?.saverKind === "koi" ? 40 : 80;
      if (now - (this.lastFrame ?? 0) < interval - 2) return;
      this.lastFrame = now;
      if (now - (this.lastFocus ?? 0) >= 1000) { this.handle.focus(); this.lastFocus = now; }
      cx.notify();
    });
  }

  // The work area comes back, and the pane that had the keyboard has it again.
  wake(cx) {
    run("layout.hide", { id: "saver" });
    for (const id of HIDE) run("layout.show", { id });
    const back = shared("black-sun.saver")?.back;
    if (back) run("pane.focus", { pane: back });
    cx.notify();
  }

  render(cx) {
    const t = theme();
    const root = v_flex().id("bs-saver").track_focus(this.handle).size_full().min_h(0).overflow_hidden().bg(t.canvas ?? t.background)
      .items_center().justify_center()
      .on_size_change((size, cx) => { this.size = size; cx.notify(); })
      .on_mouse_down("left", (_e, cx) => this.wake(cx))
      .on_key_down((_e, cx) => this.wake(cx));
    if (!this.size) return root;
    // Characters as big as leave about 40 rows; a monospace glyph is 0.6em wide. Menlo: a font
    // with no ligatures, which would pull "==" and "~~" out of their cells.
    const koi = shared("black-sun.settings")?.saverKind === "koi";
    const fs = koi ? Math.max(6.5, Math.min(8, this.size.height / 108)) : Math.max(11, Math.min(18, this.size.height / (36 * 1.2)));
    const cell = fs * 0.6, lh = fs * 1.2;
    const W = Math.max(20, Math.floor(this.size.width / cell)), H = Math.max(10, Math.floor(this.size.height / lh));
    this.palette = this.paletteOf === t.background ? this.palette : colors(t.background);
    this.paletteOf = t.background;
    const elapsed = (Date.now() - this.started) / 1000;
    const rows = koi ? this.koi.frame(W, H, cell / lh, elapsed) : frame(W, H, cell / lh, elapsed);
    this.koiPalette = this.koiPaletteOf === t.background ? this.koiPalette : koiColors(t.background);
    this.koiPaletteOf = t.background;
    const palette = koi ? this.koiPalette : this.palette;
    return root.child(v_flex().flex_none().w(W * cell).font_family("Menlo").text_size(fs).line_height(`${lh.toFixed(2)}px`)
      .children(rows.map((runs) => h_flex().flex_none().h(lh)
        .children(runs.flatMap((r) => [
          ...(r.skip ? [div().w(r.skip * cell).flex_none()] : []),
          // One cell per character: a run drawn as one text would drift off the grid.
          ...[...r.text].map((ch) => div().w(cell).flex_none().text_center().text_color(palette[r.color]).child(ch)),
        ])))));
  }
}
