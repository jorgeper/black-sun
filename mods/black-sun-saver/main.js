// black-sun's screensaver: a block of the layout's `work` column, hidden until black-sun-brand
// (saver-watch.js: nothing typed, clicked or moved for some minutes) hides the tab bar and the
// panes and shows it. It draws the selected donut or koi pond in characters. A click on it or any
// key wakes: the work area comes back and the pane that had the keyboard (shared
// "black-sun.saver".back) has it again.
import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { run, layout, theme, shared, checking, settings, window } from "herdr";
import { frame, colors } from "./donut.js";
import { createKoi, colors as koiColors } from "./koi.js";
import { grid } from "./grid.js";

const HIDE = ["top", "work-body"]; // what the screensaver takes the place of
function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) { const f = find(child, id); if (f) return f; }
  return null;
}

export default class Saver extends View {
  init(_props, cx) {
    this.size = null;
    this.currentFrame = null;
    this.koi = createKoi();
    this.shown = false;
    this.started = Date.now();
    this.handle = cx.focus_handle();
    if (checking()) return;
    // Koi target 25 frames per second; the donut keeps its original cadence. The first key
    // wakes instead of typing somewhere unseen.
    cx.timer.every(40, (cx) => {
      const node = find(layout(), "saver"), shown = !!node && !node.hidden;
      if (shown && !this.shown) { this.started = Date.now(); this.koi = createKoi(); }
      this.shown = shown;
      if (!shown || window()?.visible === false) return;
      const now = Date.now();
      const interval = shared("black-sun.settings")?.saverKind === "koi" ? 40 : 80;
      if (now - (this.lastFrame ?? 0) < interval - 2) return;
      this.lastFrame = now;
      if (now - (this.lastFocus ?? 0) >= 1000) { this.handle.focus(); this.lastFocus = now; }
      this.prepareFrame(now);
      cx.notify();
    });
  }

  // Keep the 3D simulation out of Herdr's 50 ms render callback.
  prepareFrame(now = Date.now()) {
    const koi = shared("black-sun.settings")?.saverKind === "koi";
    const cells = grid(this.size, koi, settings()?.zoom ?? 1);
    if (!cells) { this.currentFrame = null; return; }
    const background = theme().background, key = `${koi}:${background}`;
    if (this.paletteKey !== key) {
      this.palette = koi ? koiColors(background) : colors(background);
      this.paletteKey = key;
    }
    const { columns, rows, cell, lineHeight } = cells;
    const elapsed = (now - this.started) / 1000;
    this.currentFrame = {
      cells, palette: this.palette,
      rows: koi ? this.koi.frame(columns, rows, cell / lineHeight, elapsed) : frame(columns, rows, cell / lineHeight, elapsed),
    };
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
    if (!this.currentFrame) return root;
    const { cells, rows, palette } = this.currentFrame;
    const { fontSize: fs, cell, lineHeight: lh, columns: W } = cells;
    return root.child(v_flex().flex_none().w(W * cell).font_family("Menlo").text_size(fs).line_height(`${lh.toFixed(2)}px`)
      .children(rows.map((runs) => h_flex().flex_none().h(lh)
        .children(runs.flatMap((r) => [
          ...(r.skip ? [div().w(r.skip * cell).flex_none()] : []),
          ...[...r.text].map((ch) => div().w(cell).flex_none().text_center().text_color(palette[r.color]).child(ch)),
        ])))));
  }
}
