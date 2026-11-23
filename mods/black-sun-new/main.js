// black-sun's "new" dialog, in two steps, each picked with a number, the arrows and Enter, or a click:
//   1. what to start: 1 the terminal, 2 and on the installed agents;
//   2. where: the folders used most recently (five at most: those picked here before, then where
//      the open terminals are), and "Choose another folder…", which opens Finder's folder picker.
//   3. its name, for a new space or an agent added to a space: type one, or press Enter for the
//      one offered, "temp-<n>" with the first number no open space (no tab of that space) has.
//      A plain terminal added to a space starts at once, under its program's name.
// Esc closes it; ← or Backspace goes back from the second step.
// props().space: the space to add it to (the + on a space's row in the sidebar); without one it
// starts a new space with the choice in it (⌘N, and the + in the Spaces header).
// Opened by spaces-tree (its `create` command, and those buttons). The folders picked are kept in
// shared "black-sun.folders" = { <machine or "">: [folder, ...] }, newest first.
import { View, div, svg, image } from "gpui-kit";
import { ts } from "./textsize.js";
import { h_flex, v_flex, InputState, Input } from "gpui-base";
import { theme, spaces, panes, focused, window, knownAgents, run, exec, closeOverlay, props, shared, setShared } from "herdr";
import { choices, byKey, moved, command, recents, remember, pretty, places, picked, tempName, spaceName, typing, ROW, CHROME } from "./model.js";

// The last agents each machine reported (new-menu's cache), shown at once while they are checked again.
const KNOWN = "new-menu.agents";
const FOLDERS = "black-sun.folders";
const FOLDER = "mods/workspace-chrome/folder.svg";
const FOLDER_PLUS = "mods/workspace-chrome/folder-plus.svg";

export default class BlackSunNew extends View {
  init(_props, cx) {
    this.at = 0;
    // The first step's pick, once made: then the second step shows.
    this.choice = null;
    const id = props()?.space ?? null;
    this.space = id ? spaces().find((s) => s.id === id) ?? null : null;
    // A new space is on this computer; a tab is on its space's machine.
    this.machine = this.space?.machine ?? null;
    this.where = this.machine ?? "";
    this.agents = shared(KNOWN)?.[this.where] ?? [];
    this.handle = cx.focus_handle();
    this.handle.focus();
    cx.spawn(async (cx) => {
      try {
        this.agents = await knownAgents({ on: this.machine });
        setShared(KNOWN, { ...shared(KNOWN), [this.where]: this.agents });
      } catch { this.failed = true; }
      cx.notify();
    });
  }

  // The second step's rows: the folders used lately on that machine, and the row for Finder
  // (this computer, on a Mac).
  rows() {
    const mine = new Set(spaces().filter((s) => (s.machine ?? null) === this.machine).flatMap((s) => (s.tabs ?? []).map((x) => x.id)));
    const open = panes().filter((p) => p.cwd && mine.has(p.tab));
    const first = focused();
    const cwds = [...(first?.cwd && mine.has(first.tab) ? [first.cwd] : []), ...open.filter((p) => p.focused).map((p) => p.cwd), ...open.map((p) => p.cwd)];
    return places(recents(shared(FOLDERS)?.[this.where], cwds), !this.machine && window()?.platform === "macos");
  }

  // The first step's pick: on to the folders, or started at once when there is nothing to offer.
  choose(choice) {
    if (!choice) return;
    if (!this.rows().length) { this.start(choice, null); return; }
    this.choice = choice;
    this.at = 0;
  }

  // The folder is picked: a plain terminal in a space starts at once; a new space, or an agent
  // added to one, is named first (the third step).
  start(choice, folder) {
    if (!choice || (this.space && choice.terminal)) { this.finish(choice, folder, null); return; }
    this.choice = choice;
    this.folder = folder;
    // The space as it is now (its tabs may have changed since the dialog opened).
    const here = this.space ? spaces().find((s) => s.id === this.space.id) ?? this.space : null;
    this.offered = tempName(here ? (here.tabs ?? []).map((x) => x.name) : spaces().map((s) => s.name));
    this.input = InputState.new({ placeholder: this.offered, value: "" });
    // Kept in kebab-case as it is typed: a space becomes "-", capitals become small letters.
    this.input.on("change", (_e, cx) => {
      const now = this.input.value();
      const want = typing(now);
      if (want !== now) {
        const at = typing(now.slice(0, this.input.selected_range().end)).length;
        this.input.set_value(want);
        this.input.set_selected_range({ start: at, end: at });
      }
      cx.notify();
    });
    this.input.on("submit", () => this.finish(this.choice, this.folder, spaceName(this.input.value(), this.offered)));
    this.naming = true;
    this.input.focus();
  }

  finish(choice, folder, name) {
    const c = command(choice, this.space?.id ?? null, folder, name);
    if (!c) return;
    if (folder) setShared(FOLDERS, { ...shared(FOLDERS), [this.where]: remember(shared(FOLDERS)?.[this.where], folder) });
    closeOverlay(props()?.overlay);
    run(c[0], c[1]);
  }

  // The second step's pick: a folder, or Finder's picker for another one (cancelled: still here).
  place(row, cx) {
    if (!row || this.picking) return;
    if (!row.choose) { this.start(this.choice, row.folder); return; }
    this.picking = true;
    cx.spawn(async (cx) => {
      let folder = null;
      try {
        const r = await exec("osascript", ["-e", 'tell application "System Events"', "-e", "activate",
          "-e", 'set f to choose folder with prompt "Start in which folder?"', "-e", "end tell", "-e", "POSIX path of f"], { timeout: 600000 });
        if (r.code === 0) folder = picked(r.stdout);
      } catch {}
      this.picking = false;
      if (folder) this.start(this.choice, folder);
      cx.notify();
    });
  }

  // The third step: the new space's name, or the agent's.
  renderName(t) {
    const where = this.folder ? pretty(this.folder) : null;
    return v_flex().id("bs-new").size_full().text_size(ts(13))
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(props()?.overlay); cx.stop_propagation(); } })
      .child(v_flex().w_full().flex_none().p(8).bg(t.popover).border(1).border_color(t.border).rounded(10).shadow_lg().overflow_hidden()
        .child(div().flex_none().px(10).pt(6).pb(8).text_size(ts(12)).text_color(t.dim).truncate()
          .child(`${this.choice.name}${where ? ` in ${where.name}` : ""}: name ${this.space ? "it" : "the space"}`))
        .child(div().px(10).child(Input.new(this.input).h(34).px(10).rounded(8).border_1().border_color(t.accent).bg(t.background).text_size(ts(13)).text_color(t.foreground)))
        .child(div().flex_none().px(10).pt(10).pb(4).text_size(ts(11)).text_color(t.dim).truncate().child(`Enter to ${this.space ? "start" : "create"} · leave it empty for ${this.offered}`)));
  }

  render() {
    const t = theme();
    if (this.naming) return this.renderName(t);
    const second = !!this.choice;
    const list = second ? this.rows() : choices(this.agents);
    const at = Math.max(0, Math.min(this.at, list.length - 1));
    const pick = (x, cx) => (second ? this.place(x, cx) : this.choose(x));
    const number = (i) => h_flex().size(20).flex_none().rounded(5).border(1).border_color(t.border).items_center().justify_center()
      .text_size(ts(11.5)).text_color(t.muted).child(i < 9 ? String(i + 1) : "");
    const icon = (x) => (second ? svg(x.choose ? FOLDER_PLUS : FOLDER).size(14).flex_none().text_color(t.muted)
      : x.terminal ? svg("icons/shell.svg").size(14).flex_none()
      : !x.icon ? div().w(14).flex_none()
      : x.tint ? svg(x.icon).size(14).flex_none().text_color(t.foreground) : image(x.icon).size(14).flex_none());
    const label = (x) => {
      if (!second) return [div().flex_1().min_w(0).truncate().child(x.name)];
      if (x.choose) return [div().flex_1().min_w(0).truncate().child(this.picking ? "Choosing in Finder…" : "Choose another folder…")];
      const p = pretty(x.folder);
      return [div().flex_shrink(0).max_w(170).truncate().child(p.name), div().flex_1().min_w(0).truncate().text_size(ts(11.5)).text_color(t.dim).child(p.parent)];
    };
    const row = (x, i) => h_flex().id(`bs-new-${second ? "f" : "c"}-${i}`).h(ROW).flex_none().px(10).gap(10).items_center().rounded(7).cursor_pointer()
      .text_color(t.foreground).when(i === at, (el) => el.bg(t.selected)).when(i !== at, (el) => el.hover((s) => s.bg(t.hover)))
      .on_click((_e, cx) => { pick(x, cx); cx.notify(); })
      .child(number(i)).child(icon(x)).children(label(x));
    const to = this.space ? `Add to ${this.space.name}` : "New space with";
    const title = second ? `${this.choice.name}: in which folder?` : to;
    const hint = this.failed && !second ? "Could not check installed agents"
      : second ? "Press a number, or ↑ ↓ and Enter · ← back" : "Press a number, or ↑ ↓ and Enter";
    // The dialog is opened as tall as its longer step, with no frame of Herdr's: this draws its
    // own, as tall as the rows it has now, at the top of that room.
    return v_flex().id("bs-new").track_focus(this.handle).size_full().text_size(ts(13))
      .on_key_down((e, cx) => {
        if (e.modifiers?.control || e.modifiers?.platform || e.modifiers?.alt) return;
        if (e.key === "escape") { closeOverlay(props()?.overlay); return; }
        if (second && (e.key === "left" || e.key === "backspace")) { if (!this.picking) { this.choice = null; this.at = 0; } cx.notify(); return; }
        if (e.key === "enter") { pick(list[at], cx); cx.notify(); return; }
        if (e.key === "down" || e.key === "up") { this.at = moved(at, e.key === "down" ? 1 : -1, list.length); cx.notify(); return; }
        const x = byKey(e.key, list);
        if (x) { pick(x, cx); cx.notify(); }
      })
      .child(v_flex().w_full().h(CHROME + Math.min(9, Math.max(1, list.length)) * (ROW + 1)).flex_none().p(8).bg(t.popover).border(1).border_color(t.border).rounded(10).shadow_lg().overflow_hidden()
        .child(div().flex_none().px(10).pt(6).pb(8).text_size(ts(12)).text_color(t.dim).truncate().child(title))
        .child(v_flex().id("bs-new-list").flex_1().min_h(0).gap(1).overflow_y_scrollbar().children(list.map(row)))
        .child(div().flex_none().px(10).pt(8).pb(4).text_size(ts(11)).text_color(t.dim).truncate().child(hint)));
  }
}
