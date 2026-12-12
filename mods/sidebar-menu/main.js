// black-sun's right-click menus in the sidebar, drawn like Herdr's own menu (a shipped mod that
// only knows panes, tabs and spaces). spaces-tree opens it as a popup with props
// { kind: "agent", target: { terminal, tab, pane } }, { kind: "space", target: { id, git } } or
// { kind: "sort", target: { id } } (a space's sort button: sorts its rows once, see model.js).
// A space's menu (see model.js): New space and Add to space open black-sun's "new" dialog
// (black-sun-new), Rename opens its rename dialog (black-sun-rename), then worktrees, grid view
// and Remove. Each shows the key keys.json binds to it.
// An agent's menu: Rename asks for the agent's tab's name; Auto-name asks
// spaces-tree to name it from what its session is doing (shared "agent-names.request"), and
// Auto-name all every agent it can; Name after issue (per agent, on or off) asks it the same way
// to name the agent after its worktree's issue. Open in Finder asks spaces-tree to show the folder the agent
// is in (shared "black-sun.finder"; agents on this computer only). Close closes the agent (its tab, or its pane when it shares one).
// "Add to grid view" puts the agent's terminal in black-sun's grid view (shared
// "black-sun.sbs" = { on, root, ... }, see the side-by-side mod), at its right
// edge; "Remove from grid view" takes it out. A space's menu has the same item for all of
// that space's terminals (a space with only a plain terminal has no agent row to right-click).
// The grid view bar opens the agent menu for its tabs too (plain terminals included).
// ↑/↓ move, Enter runs, Esc closes. Hints show the keys bound in keys.json.
import { View, div, svg, image } from "gpui-kit";
import { ts } from "./textsize.js";
import { v_flex, h_flex } from "gpui-base";
import { run, props, closeOverlay, openOverlay, theme, keys, agents, panes, spaces, shared, setShared } from "herdr";
import { spaceItems, sortItems, besideItems, besideWith } from "./model.js";
import { KEY as ARCHIVED, archive, isArchived, show as showArchived, isShown as showsArchived } from "./archive.js";
import { FLAGS, flagged, toggleFlag } from "./flags.js";
import { KEY as TAGS, COLORS, normalize as tagState, tagOf, tagName, assign, assignSlot } from "./tags.js";

// The selected palette's colors (black-sun-settings keeps them in shared "black-sun.palettes").
function paletteColors() {
  const p = shared("black-sun.palettes");
  const colors = (p?.palettes ?? []).find((x) => x.id === p?.current)?.colors;
  return Array.isArray(colors) && colors.length ? colors : COLORS;
}

// The agents Herdr's + menu last found on each machine (that mod keeps them in shared state).
const KNOWN = "new-menu.agents";

// black-sun's grid view (the side-by-side mod owns the state's shape; see besideWith in model.js).
const SBS = "black-sun.sbs";
const besideNow = () => besideItems(shared(SBS));
// Adds the terminals when any of them is missing from the grid, else takes them all out.
const besideToggle = (terminals) => setShared(SBS, besideWith(shared(SBS), terminals, !terminals.every((x) => besideNow().includes(x))));

// The key bound to a command, in keys.json's global section or this layout's.
function shortcut(action) {
  const layout = shared("layout");
  const k = keys().find((b) => (b.section === "global" || b.section === `layout:${layout}`) && b.action === action);
  return k ? k.keys : "";
}

// black-sun's "new" dialog (black-sun-new), sized as spaces-tree's openNew sizes it: what to
// start, then where; `space`: the space to add it to, null for a new space.
function openNew(space) {
  const where = (space && spaces().find((s) => s.id === space)?.machine) || "";
  const count = 1 + (shared(KNOWN)?.[where] ?? []).filter((a) => a.installed).length;
  openOverlay({ mod: "black-sun-new", kind: "dialog", frame: "none", width: 360, height: 86 + Math.min(9, Math.max(6, count)) * 34, props: { space } });
}

// black-sun's rename dialog (black-sun-rename) for a tab or a space, with the name it has now.
function rename(kind, id) {
  const all = spaces();
  const tab = kind === "tab" ? all.flatMap((s) => s.tabs ?? []).find((x) => x.id === id) : null;
  const value = kind === "space" ? all.find((s) => s.id === id)?.name ?? "" : tab?.named && tab.name !== "<new>" ? tab.name : "";
  openOverlay({ mod: "black-sun-rename", kind: "dialog", width: 420, height: 214, props: { kind, id, value } });
}

function agentItems(target) {
  const a = agents().find((x) => x.address === target?.terminal);
  const nameable = !!a && !a.address.includes("/") && ["claude", "codex"].includes(a.program?.key);
  const local = !!a && !a.address.includes("/");
  const beside = besideNow().includes(target?.terminal);
  const archived = !!target?.terminal && isArchived(shared(ARCHIVED), target.terminal);
  return [
    // black-sun's rename dialog (black-sun-rename), which keeps the name in kebab-case.
    { label: "Rename", icon: "mods/workspace-chrome/square-pen.svg", key: shortcut("spaces-tree.rename"), on: true,
      go: () => rename("tab", target.tab) },
    { label: flagged(shared(FLAGS), target?.terminal) ? "Unflag agent" : "Flag agent",
      icon: "mods/sidebar-menu/flag.svg", key: "", on: !!a,
      go: () => setShared(FLAGS, toggleFlag(shared(FLAGS), target.terminal)) },
    { label: "Auto-name", icon: "mods/sidebar-menu/sparkles.svg", key: shortcut("spaces-tree.auto-name"), on: nameable,
      tip: nameable ? "Name it after what its session is doing now" : "Claude Code and Codex agents on this computer only",
      go: () => setShared("agent-names.request", { terminal: target.terminal, at: Date.now() }) },
    { label: "Auto-name all", icon: "mods/sidebar-menu/sparkles.svg", key: shortcut("spaces-tree.auto-name-all"), on: true,
      tip: "Name every Claude Code and Codex agent after what it's doing now",
      go: () => setShared("agent-names.request", { all: true, at: Date.now() }) },
    // Per agent: on, its name is the title of the issue its worktree is working on (the branch
    // work/<number>-<words> says which), as the Claude Code status line shows it; off, its own
    // title again. spaces-tree says whether it is on (target.issue) and does the naming.
    { label: target?.issue ? "Stop naming after issue" : "Name after issue", icon: "mods/workspace-chrome/git-branch.svg", key: "", on: !!target?.terminal,
      tip: target?.issue ? "Back to the name its own title gives it" : "Name it after the issue its worktree is working on (branch work/<number>-…)",
      go: () => setShared("agent-names.request", { terminal: target.terminal, issue: !target.issue, at: Date.now() }) },
    { label: "Open in Finder", icon: "mods/workspace-chrome/folder.svg", key: shortcut("spaces-tree.open-finder"), on: local,
      tip: local ? "Show the folder this agent is in" : "Agents on this computer only",
      go: () => setShared("black-sun.finder", { terminal: target.terminal, at: Date.now() }) },
    { label: beside ? "Remove from grid view" : "Add to grid view", icon: "mods/side-by-side/grid.svg", key: "", on: !!target?.terminal,
      tip: beside ? "Take it out of the grid view; it keeps running" : "Show it next to the others in the grid view (the switch at the top right)",
      go: () => besideToggle([target.terminal]) },
    // Archive: hidden from its space's list, still running; the space's menu shows it again.
    archived
      ? { label: "Unarchive", icon: "mods/sidebar-menu/archive.svg", key: "", on: true, tip: "Show it in its space's list again",
          go: () => setShared(ARCHIVED, archive(shared(ARCHIVED), target.terminal, false)) }
      : { label: "Archive", icon: "mods/sidebar-menu/archive.svg", key: "", on: !!target?.terminal, tip: "Hide it in its space's list; it keeps running",
          go: () => setShared(ARCHIVED, archive(shared(ARCHIVED), target.terminal, true)) },
    // Close the agent: its whole tab when it's alone there (as the tab menu's Close), else only its
    // pane, so the tab's other panes keep running. Herdr confirms when something is running.
    closeItem(target),
  ];
}

function closeItem(target) {
  const alone = panes().filter((p) => p.tab === target?.tab).length <= 1;
  return alone
    ? { label: "Close", icon: "mods/workspace-chrome/x.svg", key: shortcut("tab.close"), on: true, gap: true,
        go: () => run("tab.close", { id: target.tab }) }
    : { label: "Close pane", icon: "mods/workspace-chrome/x.svg", key: shortcut("pane.close"), on: !!target?.pane, gap: true,
        tip: "Closes this agent's pane; the tab's other panes stay", go: () => run("pane.close", { pane: target.pane }) };
}

// A menu item's icon: an svg path, or an agent's program icon (a glyph or a picture).
function itemIcon(it, t) {
  const color = it.on === false ? t.dim : t.muted;
  if (it.dot) return div().w(14).flex_none().flex().justify_center().child(div().size(10).rounded(3).bg(it.dot));
  if (it.program?.icon) return it.program.tint ? svg(it.program.icon).size(14).flex_none().text_color(t.foreground) : image(it.program.icon).w(14).h(14).flex_none();
  return it.icon ? svg(it.icon).size(14).flex_none().text_color(color) : div().w(14).flex_none();
}

export default class SidebarMenu extends View {
  init(_props, cx) {
    this.at = 0;
    this.handle = cx.focus_handle();
    this.handle.focus();
    const p = props() ?? {};
  }

  list() {
    const p = props() ?? {};
    if (p.kind === "sort") return sortItems(p.target?.id).map((it) => ({ ...it, on: true,
      go: () => setShared("black-sun.sort", { ...it.sort, at: Date.now() }) }));
    if (p.kind !== "space") return agentItems(p.target);
    // The space's terminals, for its grid view item: "all" once every one of them is there.
    const tabs = new Set((spaces().find((s) => s.id === p.target?.id)?.tabs ?? []).map((x) => x.id));
    const mine = panes().filter((x) => x.terminal && tabs.has(x.tab)).map((x) => x.terminal);
    const beside = !mine.length ? null : mine.every((x) => besideNow().includes(x)) ? "all" : "some";
    const hidden = mine.filter((x) => isArchived(shared(ARCHIVED), x)).length;
    const archived = { count: hidden, shown: showsArchived(shared(ARCHIVED), p.target?.id) };
    return spaceItems(p.target?.git ?? null, p.target?.id, shortcut, beside, archived).map((it) => ({
      ...it, on: true,
      go: it.beside
        ? () => besideToggle(mine)
        // black-sun's "new" dialog (black-sun-new), as spaces-tree opens it: for a new space, or
        // for a terminal or agent in this one.
        : it.create || it.add
        ? () => openNew(it.add ?? null)
        : it.worktree
        ? () => openOverlay({ mod: "worktree", kind: "dialog", ...(it.worktree.action === "open" ? { width: 560, height: 480 } : { width: 440, height: 260 }), props: it.worktree })
        : it.rename
        ? () => rename("space", it.rename)
        : it.archive
        ? () => setShared(ARCHIVED, showArchived(shared(ARCHIVED), it.archive, !archived.shown))
        : () => run(it.cmd, it.args),
    }));
  }

  // A space's tag, picked by color: a hollow square for none, then the palette's colors. The
  // space's name in the sidebar takes the color; the one it has now is outlined.
  tagRow(t, space) {
    const state = tagState(shared(TAGS));
    const mine = tagOf(state, space);
    const colors = paletteColors();
    const pick = (next) => { setShared(TAGS, next); closeOverlay(props()?.overlay); };
    return v_flex()
      .child(div().mx(7).my(4).h(1).bg(t.border))
      .child(h_flex().px(8).py(7).gap(4).flex_wrap().items_center()
        .child(div().id("tag-none").size(14).flex_none().rounded(4).cursor_pointer()
          .border(1.5).border_color(mine ? t.dim + "88" : t.foreground)
          .hover((s) => s.opacity(0.8)).tooltip("No tag: the name in the text color")
          .on_click(() => pick(assign(tagState(shared(TAGS)), space, null))))
        .children(colors.map((c, i) => {
          const named = state.tags.find((x) => x.slot === i);
          return div().id(`tag-c-${i}`).size(14).flex_none().rounded(4).bg(c).cursor_pointer()
            .border(2).border_color(mine && mine.slot === i ? t.foreground : c)
            .hover((s) => s.opacity(0.8))
            .tooltip(named?.name.trim() ? tagName(named) : "Tag this space: its name in this color")
            .on_click(() => pick(assignSlot(tagState(shared(TAGS)), space, i, colors).state));
        })));
  }

  choose(it) {
    if (!it?.on || it.header || it.tags) return;
    closeOverlay(props()?.overlay);
    it.go();
  }

  render(cx) {
    const t = theme();
    const list = this.list();
    const picks = list.map((it, i) => i).filter((i) => !list[i].header && !list[i].tags && list[i].on);
    if (!picks.includes(this.at)) this.at = picks[0] ?? 0;
    const step = (d) => { const k = picks.indexOf(this.at); this.at = picks[(k + d + picks.length) % picks.length]; };
    return v_flex()
      .id("sidebar-menu")
      .track_focus(this.handle)
      .w_full()
      .min_h(0)
      .p(5)
      .bg(t.popover)
      .text_size(ts(12.8))
      .on_key_down((e, cx) => {
        if (e.key === "down") step(1);
        else if (e.key === "up") step(-1);
        else if (e.key === "enter") this.choose(list[this.at]);
        else if (e.key === "escape") closeOverlay(props().overlay);
        else return;
        cx.notify();
      })
      .children(list.map((it, i) => it.tags
        ? this.tagRow(t, it.tags)
        : it.header
        ? div().px(9).pt(6).pb(4).text_size(ts(11)).text_color(t.dim).child(it.header)
        : v_flex()
          .when(!!it.gap, (el) => el.child(div().mx(7).my(4).h(1).bg(t.border)))
          .child(h_flex()
            .id(`smi-${i}`)
            .h(31)
            .px(8)
            .gap(9)
            .rounded(7)
            .items_center()
            .justify_between()
            .text_color(it.on ? t.foreground : t.dim)
            .when(i === this.at && it.on, (el) => el.bg(t.selected))
            .when(it.on, (el) => el.hover((s) => s.bg(t.hover)).cursor_pointer())
            .when(!!it.tip, (el) => el.tooltip(it.tip))
            .on_click(() => this.choose(it))
            .child(itemIcon(it, t))
            .child(div().flex_1().child(it.label))
            .child(div().text_size(ts(11)).text_color(t.dim).child(it.key)))));
  }
}
