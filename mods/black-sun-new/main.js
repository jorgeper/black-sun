// black-sun's "new" dialog, in steps, each picked with a number, the arrows and Enter, or a click:
//   0. on which machine, for a new space when more than this computer can take one: this
//      computer, then each connected machine; it starts on the one used last.
//   1. what to start: 1 the terminal, 2 and on the installed agents (that machine's);
//   2. where: the folders used most recently there (five at most: those picked here before, then
//      where the open terminals are), and a row for another one: on this Mac "Choose another
//      folder…", which opens Finder's folder picker; on another machine "Type another path…",
//      a field whose path ("~" is that machine's home) is checked there before going on.
//   3. its name, for a new space or an agent added to a space: type one, or press Enter for the
//      one offered, "temp-<n>" with the first number no open space (no tab of that space) has.
//      A plain terminal added to a space starts at once, under its program's name.
// Esc closes it (in the path field it goes back to the folders); ← or Backspace goes back a step.
// props().space: the space to add it to (the + on a space's row in the sidebar); without one it
// starts a new space with the choice in it (⌘N, and the + in the Spaces header).
// props().machine: the machine the new space is on, already picked ("" for this computer: the +
// on a machine's row in the sidebar); without it, step 0 asks.
// Opened by spaces-tree (its `create` command, and those buttons). The folders picked are kept in
// shared "black-sun.folders" = { <machine or "">: [folder, ...] }, newest first; the machine
// picked in step 0 in shared "black-sun.machine" (its name, "" for this computer).
import { View, div, svg, image } from "gpui-kit";
import { ts } from "./textsize.js";
import { h_flex, v_flex, InputState, Input } from "gpui-base";
import { theme, spaces, machines, panes, focused, window, knownAgents, run, exec, closeOverlay, props, shared, setShared } from "herdr";
import { choices, byKey, moved, command, recents, remember, pretty, places, picked, tempName, spaceName, typing, machineRows, startAt, typedPath, RESOLVE, ROW, CHROME } from "./model.js";

// The last agents each machine reported (new-menu's cache), shown at once while they are checked again.
const KNOWN = "new-menu.agents";
const FOLDERS = "black-sun.folders";
const FOLDER = "mods/workspace-chrome/folder.svg";
const FOLDER_PLUS = "mods/workspace-chrome/folder-plus.svg";
const MACHINE = "black-sun.machine";
const MONITOR = "mods/workspace-chrome/monitor.svg";
const SERVER = "mods/workspace-chrome/server.svg";

export default class BlackSunNew extends View {
  init(_props, cx) {
    this.at = 0;
    // The first step's pick, once made: then the second step shows.
    this.choice = null;
    const id = props()?.space ?? null;
    this.space = id ? spaces().find((s) => s.id === id) ?? null : null;
    // A tab is on its space's machine. A new space is on the machine it was opened for
    // (props().machine), else the one picked in the first step when there is more than this computer.
    const given = props()?.machine;
    this.targets = this.space || typeof given === "string" ? [] : machineRows(machines());
    this.asked = this.targets.length > 1;
    this.asking = this.asked;
    if (this.asking) this.at = startAt(this.targets, shared(MACHINE));
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.setMachine(this.space ? this.space.machine ?? null : given || null, cx);
  }

  // The machine it all happens on (null: this computer): its agents, shown at once from the
  // menus' cache, then checked again.
  setMachine(machine, cx) {
    this.machine = machine || null;
    this.where = this.machine ?? "";
    this.agents = shared(KNOWN)?.[this.where] ?? [];
    this.failed = false;
    const where = this.where;
    cx.spawn(async (cx) => {
      let agents = null;
      try { agents = await knownAgents({ on: machine || null }); } catch {}
      if (agents) setShared(KNOWN, { ...shared(KNOWN), [where]: agents });
      // Another machine may have been picked while this one answered.
      if (where !== this.where) return;
      if (agents) this.agents = agents; else this.failed = true;
      cx.notify();
    });
  }

  // The first step's pick, when it is asked: on to what to start there.
  pickMachine(row, cx) {
    if (!row) return;
    this.asking = false;
    this.at = 0;
    this.setMachine(row.machine, cx);
  }

  // The second step's rows: the folders used lately on that machine, and the row for another:
  // Finder's picker (this computer, on a Mac), or a typed path (another machine).
  rows() {
    const mine = new Set(spaces().filter((s) => (s.machine ?? null) === this.machine).flatMap((s) => (s.tabs ?? []).map((x) => x.id)));
    const open = panes().filter((p) => p.cwd && mine.has(p.tab));
    const first = focused();
    const cwds = [...(first?.cwd && mine.has(first.tab) ? [first.cwd] : []), ...open.filter((p) => p.focused).map((p) => p.cwd), ...open.map((p) => p.cwd)];
    return places(recents(shared(FOLDERS)?.[this.where], cwds), !this.machine && window()?.platform === "macos", !!this.machine);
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
    const c = command(choice, this.space?.id ?? null, folder, name, this.space ? null : this.machine);
    if (!c) return;
    if (this.asked) setShared(MACHINE, this.where);
    if (folder) setShared(FOLDERS, { ...shared(FOLDERS), [this.where]: remember(shared(FOLDERS)?.[this.where], folder) });
    closeOverlay(props()?.overlay);
    run(c[0], c[1]);
  }

  // The second step's pick: a folder, or another one: typed (another machine), or from Finder's
  // picker (cancelled: still here).
  place(row, cx) {
    if (!row || this.picking) return;
    if (row.type) { this.askPath(); return; }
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

  // "Type another path…": a field for a folder on the other machine.
  askPath() {
    this.pathInput = InputState.new({ placeholder: "~/src/…", value: "" });
    this.pathError = null;
    this.pathInput.on("change", (_e, cx) => { if (this.pathError) { this.pathError = null; cx.notify(); } });
    this.pathInput.on("submit", (_e, cx) => this.checkPath(cx));
    this.typingPath = true;
    this.pathInput.focus();
  }

  // Enter in that field: the path is asked of the machine; a folder there goes on to the next
  // step as the folder picked, anything else says why and stays.
  checkPath(cx) {
    if (this.checkingPath) return;
    const path = typedPath(this.pathInput.value());
    const machine = this.machine;
    this.checkingPath = true;
    this.pathError = null;
    cx.notify();
    cx.spawn(async (cx) => {
      let folder = null;
      let why = `No folder ${path} on ${machine}`;
      try {
        const r = await exec("sh", ["-c", RESOLVE, "sh", path], { on: machine, timeout: 15000 });
        if (r.code === 0) folder = picked(r.stdout);
      } catch { why = `Couldn't ask ${machine}`; }
      this.checkingPath = false;
      // Esc went back to the folders while it was asked.
      if (!this.typingPath) return;
      if (folder) { this.typingPath = false; this.start(this.choice, folder); }
      else this.pathError = why;
      cx.notify();
    });
  }

  renderPath(t) {
    const hint = this.checkingPath ? `Asking ${this.machine}…` : this.pathError ?? "Enter to use it · ~ is its home folder · Esc back";
    return v_flex().id("bs-new").size_full().text_size(ts(13))
      .on_key_down((e, cx) => {
        if (e.key !== "escape") return;
        this.typingPath = false;
        this.handle.focus();
        cx.stop_propagation();
        cx.notify();
      })
      .child(v_flex().w_full().flex_none().p(8).bg(t.popover).border(1).border_color(t.border).rounded(10).shadow_lg().overflow_hidden()
        .child(div().flex_none().px(10).pt(6).pb(8).text_size(ts(12)).text_color(t.dim).truncate()
          .child(`${this.choice.name}: which folder on ${this.machine}?`))
        .child(div().px(10).child(Input.new(this.pathInput).h(34).px(10).rounded(8).border_1().border_color(this.pathError ? t.blocked : t.accent).bg(t.background).text_size(ts(13)).text_color(t.foreground)))
        .child(div().flex_none().px(10).pt(10).pb(4).text_size(ts(11)).text_color(this.pathError && !this.checkingPath ? t.blocked : t.dim).truncate().child(hint)));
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
    if (this.typingPath) return this.renderPath(t);
    const first = this.asking;
    const second = !first && !!this.choice;
    const list = first ? this.targets : second ? this.rows() : choices(this.agents);
    const at = Math.max(0, Math.min(this.at, list.length - 1));
    const pick = (x, cx) => (first ? this.pickMachine(x, cx) : second ? this.place(x, cx) : this.choose(x));
    const number = (i) => h_flex().size(20).flex_none().rounded(5).border(1).border_color(t.border).items_center().justify_center()
      .text_size(ts(11.5)).text_color(t.muted).child(i < 9 ? String(i + 1) : "");
    const icon = (x) => (first ? svg(x.machine ? SERVER : MONITOR).size(14).flex_none().text_color(t.muted)
      : second ? svg(x.choose || x.type ? FOLDER_PLUS : FOLDER).size(14).flex_none().text_color(t.muted)
      : x.terminal ? svg("icons/shell.svg").size(14).flex_none()
      : !x.icon ? div().w(14).flex_none()
      : x.tint ? svg(x.icon).size(14).flex_none().text_color(t.foreground) : image(x.icon).size(14).flex_none());
    const label = (x) => {
      if (!second) return [div().flex_1().min_w(0).truncate().child(x.name)];
      if (x.type) return [div().flex_1().min_w(0).truncate().child("Type another path…")];
      if (x.choose) return [div().flex_1().min_w(0).truncate().child(this.picking ? "Choosing in Finder…" : "Choose another folder…")];
      const p = pretty(x.folder);
      return [div().flex_shrink(0).max_w(170).truncate().child(p.name), div().flex_1().min_w(0).truncate().text_size(ts(11.5)).text_color(t.dim).child(p.parent)];
    };
    const row = (x, i) => h_flex().id(`bs-new-${first ? "m" : second ? "f" : "c"}-${i}`).h(ROW).flex_none().px(10).gap(10).items_center().rounded(7).cursor_pointer()
      .text_color(t.foreground).when(i === at, (el) => el.bg(t.selected)).when(i !== at, (el) => el.hover((s) => s.bg(t.hover)))
      .on_click((_e, cx) => { pick(x, cx); cx.notify(); })
      .child(number(i)).child(icon(x)).children(label(x));
    const to = this.space ? `Add to ${this.space.name}` : this.machine ? `New space on ${this.machine} with` : "New space with";
    const title = first ? "New space on" : second ? `${this.choice.name}: in which folder?` : to;
    const hint = this.failed && !first && !second ? "Could not check installed agents"
      : second || (!first && this.asked) ? "Press a number, or ↑ ↓ and Enter · ← back" : "Press a number, or ↑ ↓ and Enter";
    // The dialog is opened as tall as its longer step, with no frame of Herdr's: this draws its
    // own, as tall as the rows it has now, at the top of that room.
    return v_flex().id("bs-new").track_focus(this.handle).size_full().text_size(ts(13))
      .on_key_down((e, cx) => {
        if (e.modifiers?.control || e.modifiers?.platform || e.modifiers?.alt) return;
        if (e.key === "escape") { closeOverlay(props()?.overlay); return; }
        if (second && (e.key === "left" || e.key === "backspace")) { if (!this.picking) { this.choice = null; this.at = 0; } cx.notify(); return; }
        // From what to start, back to which machine (when that was asked).
        if (!first && this.asked && (e.key === "left" || e.key === "backspace")) { this.asking = true; this.at = startAt(this.targets, this.where); cx.notify(); return; }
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
