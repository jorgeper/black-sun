// Usage limits as four bars: Claude (all models), Fable and Codex for the week, and Copilot for
// the month. Claude's come from the same endpoint Claude Code's /usage reads, using Claude
// Code's own login from the macOS keychain; the token stays inside the shell
// command and is never kept here. Codex's come from its newest session log. Copilot's are its
// premium requests, from the endpoint Copilot itself reads, through the GitHub CLI's login.
//
// Two copies in the layout. The one with props {head: true} sits in the sidebar's "tools" row:
// it fetches, puts the readings in shared state, and shows the four percentages and a chevron
// that opens the other copy, the "usage" block under the row, which draws the bars (full rows,
// or compact: one line). While the bars are open, the head shows refresh and the view switch.

import { View, div, svg } from "gpui-kit";
import { ts } from "./textsize.js";
import { v_flex, h_flex } from "gpui-base";
import { exec, theme, layout, shared, setShared, run, props, openOverlay, focused } from "herdr";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}
const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

// On the rail, when the usage bars' block is open at its full height, this block draws skills, MCP and the bars one under the other, and the tools row above it stays empty.
const railStack = () => { const n = find(layout(), "usage"); return !!n && !n.hidden && (n.size?.px ?? 0) >= FULL; };

// The bars' block, and its height for each view.
const BLOCK = "usage";
const COMPACT = 48;
const FULL = 108;
const COMPACT_KEY = "weekly-usage.compact";
const READINGS_KEY = "weekly-usage.readings";
const isCompact = () => shared(COMPACT_KEY) === true;
const isOpen = () => { const n = find(layout(), BLOCK); return !!n && !n.hidden; };
const openHeight = () => (isCompact() ? COMPACT : FULL);
function toggleOpen() {
  if (isOpen()) { run("layout.hide", { id: BLOCK }); return; }
  run("layout.resize", { id: BLOCK, px: openHeight() });
  run("layout.show", { id: BLOCK });
}
function toggleCompact() {
  setShared(COMPACT_KEY, !isCompact());
  run("layout.resize", { id: BLOCK, px: openHeight() });
}

// Claude, Fable and Copilot refresh every black-sun setting "usageMinutes" (1, 5, 15 or 30; default 5).
const claudeEvery = () => ([1, 5, 15, 30].includes(shared("black-sun.settings")?.usageMinutes) ? shared("black-sun.settings").usageMinutes : 5) * 60000;
const CODEX_EVERY = 60000;

const CLAUDE_SH = `
cred=$(security find-generic-password -s "Claude Code-credentials" -w 2>/dev/null) || { echo '{"error":"no Claude Code login in the keychain"}'; exit 0; }
tok=$(printf '%s' "$cred" | /usr/bin/python3 -c 'import sys,json; print(json.load(sys.stdin)["claudeAiOauth"]["accessToken"])' 2>/dev/null)
[ -n "$tok" ] || { echo '{"error":"could not read the Claude Code login"}'; exit 0; }
curl -s --max-time 20 https://api.anthropic.com/api/oauth/usage -H "Authorization: Bearer $tok" -H "anthropic-beta: oauth-2025-04-20"
`;

// Copilot's premium requests this month. Only the quota comes back, never the login. A Mac app's
// PATH leaves out Homebrew, where gh usually is.
const COPILOT_SH = `
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
command -v gh >/dev/null || { echo '{"error":"the GitHub CLI (gh) is not installed"}'; exit 0; }
gh api /copilot_internal/user --jq '{premium: .quota_snapshots.premium_interactions, reset: .quota_reset_date}' 2>/dev/null \
  || echo '{"error":"gh could not read the Copilot quota (is gh signed in?)"}'
`;

// The last rate-limit reading in the newest Codex session that has one.
const CODEX_SH = `
for f in $(ls -t $(find "$HOME/.codex/sessions" -name '*.jsonl' -mtime -8 2>/dev/null) 2>/dev/null | head -20); do
  line=$(grep '"rate_limits":{' "$f" | tail -1)
  [ -n "$line" ] && { printf '%s' "$line"; exit 0; }
done
`;

function left(ms) {
  if (!(ms > 0)) return "";
  const h = Math.floor(ms / 3600000);
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h >= 1) return `${h}h`;
  return `${Math.max(1, Math.floor(ms / 60000))}m`;
}

export default class UsageBars extends View {
  init(_props, cx) {
    this.head = !!props()?.head;
    // name -> { percent, resets (ms), error }
    this.bars = { claude: null, fable: null, codex: null, copilot: null };
    // The head fetches; so does a lone bars block (a layout without the head).
    this.fetches = this.head || !find(layout(), "usage-head");
    if (!this.head) {
      const px = find(layout(), BLOCK)?.size?.px;
      if (isOpen() && px !== openHeight()) run("layout.resize", { id: BLOCK, px: openHeight() });
    }
    if (!this.fetches) return;
    this.refreshClaude(cx);
    this.refreshCodex(cx);
    this.refreshCopilot(cx);
    cx.timer.every(30000, (cx) => {
      if (Date.now() - (this.claudeAt ?? 0) >= claudeEvery()) this.refreshClaude(cx);
      if (Date.now() - (this.copilotAt ?? 0) >= claudeEvery()) this.refreshCopilot(cx);
    });
    cx.timer.every(CODEX_EVERY, (cx) => this.refreshCodex(cx));
  }

  publish() {
    setShared(READINGS_KEY, this.bars);
  }

  readings() {
    if (this.fetches) return this.bars;
    const r = shared(READINGS_KEY);
    return r && typeof r === "object" ? r : { claude: null, fable: null, codex: null, copilot: null };
  }

  refresh(cx) {
    this.refreshClaude(cx);
    this.refreshCodex(cx);
    this.refreshCopilot(cx);
  }

  refreshCopilot(cx) {
    if (this.copilotBusy) return;
    this.copilotBusy = true;
    this.copilotAt = Date.now();
    cx.spawn(async (cx) => {
      try {
        const r = await exec("sh", ["-c", COPILOT_SH], { timeout: 30000 });
        const j = JSON.parse(r.stdout);
        if (j.error) throw new Error(j.error);
        if (!j.premium) throw new Error("Copilot reported no premium request quota");
        // The month ends at the start of the reset day, in UTC.
        const resets = j.reset ? Date.parse(`${j.reset}T00:00:00Z`) : null;
        this.bars.copilot = j.premium.unlimited
          ? { percent: 0, resets, period: "month", unlimited: true }
          : { percent: 100 - (j.premium.percent_remaining ?? 100), resets, period: "month" };
      } catch (e) {
        this.bars.copilot = { ...(this.bars.copilot ?? {}), error: String(e.message ?? e) };
      }
      this.copilotBusy = false;
      this.publish();
      cx.notify();
    });
  }

  refreshClaude(cx) {
    if (this.claudeBusy) return;
    this.claudeBusy = true;
    this.claudeAt = Date.now();
    cx.spawn(async (cx) => {
      try {
        const r = await exec("sh", ["-c", CLAUDE_SH], { timeout: 30000 });
        const j = JSON.parse(r.stdout);
        if (j.error && !j.limits) throw new Error(typeof j.error === "string" ? j.error : j.error.message ?? "Claude usage unavailable");
        const limits = j.limits ?? [];
        const all = limits.find((l) => l.kind === "weekly_all");
        const fable = limits.find((l) => l.group === "weekly" && /fable/i.test(l.scope?.model?.display_name ?? ""));
        const bar = (l, fallback) => l ? { percent: l.percent, resets: Date.parse(l.resets_at) }
          : fallback ? { percent: fallback.utilization, resets: Date.parse(fallback.resets_at) } : { percent: 0, resets: null };
        this.bars.claude = bar(all, j.seven_day);
        this.bars.fable = bar(fable);
      } catch (e) {
        const error = String(e.message ?? e);
        // Keep the last good reading; say it couldn't refresh.
        this.bars.claude = { ...(this.bars.claude ?? {}), error };
        this.bars.fable = { ...(this.bars.fable ?? {}), error };
      }
      this.claudeBusy = false;
      this.publish();
      cx.notify();
    });
  }

  refreshCodex(cx) {
    cx.spawn(async (cx) => {
      try {
        const r = await exec("sh", ["-c", CODEX_SH], { timeout: 15000 });
        if (!r.stdout.trim()) throw new Error("no Codex session in the last week");
        const rl = JSON.parse(r.stdout).payload?.rate_limits ?? {};
        const w = [rl.primary, rl.secondary].find((x) => x?.window_minutes === 10080) ?? rl.secondary ?? rl.primary;
        if (!w) throw new Error("Codex reported no weekly window");
        const resets = w.resets_at * 1000;
        // A reading from before the reset says nothing about this week.
        this.bars.codex = { percent: resets < Date.now() ? 0 : w.used_percent, resets: resets < Date.now() ? null : resets };
      } catch (e) {
        this.bars.codex = { ...(this.bars.codex ?? {}), error: String(e.message ?? e) };
      }
      this.publish();
      cx.notify();
    });
  }

  color(t, p) {
    return p >= 80 ? t.blocked : p >= 60 ? t.ansi3 : t.ansi2;
  }

  // A bar's percent (0–100), whether there is a reading, and its tooltip.
  reading(label, b) {
    const p = Math.max(0, Math.min(100, Math.round(b?.percent ?? 0)));
    const known = !!b && b.percent != null;
    const tip = [
      `${label}: ${!known ? "no reading yet" : b.unlimited ? "unlimited" : `${p}% of the ${b.period === "month" ? "monthly premium requests" : "weekly limit"} used`}`,
      b?.resets ? `resets ${new Date(b.resets).toLocaleString()}` : null,
      b?.error ? `last refresh failed: ${b.error}` : null,
    ].filter(Boolean).join("\n");
    return { p, known, tip };
  }

  bar(t, id, label, b, now) {
    const { p, known, tip } = this.reading(label, b);
    const resets = b?.resets ? left(b.resets - now) : "";
    return h_flex()
      .id(`usage-${id}`)
      .h(24)
      .px(8)
      .gap(8)
      .flex_none()
      .items_center()
      .rounded(6)
      .hover((s) => s.bg(t.hover))
      .tooltip(tip)
      // Wide enough for "Claude" in a monospace UI font (Black Sun TUI), on one line.
      .child(div().w(58).flex_none().truncate().text_size(ts(12)).text_color(t.muted).child(label))
      .child(div().flex_1().h(6).rounded(3).bg(t.raised)
        .child(div().h_full().rounded(3).w(`${p}%`).bg(known ? this.color(t, p) : t.dim)))
      .child(div().w(32).flex_none().text_right().text_size(ts(11.5)).text_color(b?.error ? t.dim : t.foreground).child(known ? `${p}%` : "–"))
      .child(div().w(44).flex_none().text_right().text_size(ts(11)).text_color(t.dim).child(resets));
  }

  // Compact: the four side by side, label and percent over a thin bar.
  cell(t, id, label, b) {
    const { p, known, tip } = this.reading(label, b);
    return v_flex()
      .id(`usage-${id}`)
      .flex_1()
      .min_w(0)
      .gap(5)
      .px(6)
      .py(4)
      .rounded(6)
      .hover((s) => s.bg(t.hover))
      .tooltip(tip)
      .child(h_flex().gap(4).items_center().justify_between()
        .child(div().min_w(0).truncate().text_size(ts(11.5)).text_color(t.muted).child(label))
        .child(div().flex_none().text_size(ts(11)).text_color(b?.error ? t.dim : t.foreground).child(known ? `${p}%` : "–")))
      .child(div().w_full().h(4).rounded(2).bg(t.raised)
        .child(div().h_full().rounded(2).w(`${p}%`).bg(known ? this.color(t, p) : t.dim)));
  }

  // The rail: four thin bars, details in their tooltips.
  thin(t, id, label, b) {
    const { p, known, tip } = this.reading(label, b);
    return div().id(`usage-${id}`).w(20).h(4).rounded(2).bg(t.raised)
      .tooltip(tip)
      .child(div().h_full().rounded(2).w(`${p}%`).bg(known ? this.color(t, p) : t.dim));
  }

  button(t, id, tip, onClick, icon) {
    return div().id(id).size(22).flex_none().flex().items_center().justify_center()
      .rounded(6).text_color(t.dim).cursor_pointer()
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip(tip)
      .on_click(onClick)
      .child(icon);
  }

  // In the tools row: the percentages (or, with the bars open, refresh and the view switch)
  // and the chevron that opens the bars.
  renderHead(t, rows, bars) {
    const open = isOpen();
    const chevron = this.button(t, "usage-open", open ? "Hide the usage bars" : "Show the usage bars", () => toggleOpen(),
      svg(`mods/workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(13));
    const base = h_flex().size_full().bg(t.chrome).items_center();
    if (narrow()) {
      if (railStack()) return base;
      return base.id("usage-head").justify_center().cursor_pointer().on_click(() => toggleOpen())
        .child(v_flex().gap(3).children(rows.map(([id, label]) => this.thin(t, id, label, bars[id]))));
    }
    return base.pl(4).pr(8).gap(2)
      .when(!open, (el) => el.child(h_flex().id("usage-summary").flex_1().min_w(0).gap(7).items_center().text_size(ts(11.5))
        .tooltip(rows.map(([id, label]) => this.reading(label, bars[id]).tip.split("\n").slice(0, 2).join(", ")).join("\n"))
        .children(rows.map(([id, label]) => {
          const { p, known } = this.reading(label, bars[id]);
          return div().text_color(known ? this.color(t, p) : t.dim).child(known ? `${p}%` : "–");
        }))))
      .when(open, (el) => el.child(div().flex_1())
        .child(this.button(t, "usage-refresh", "Refresh usage", (_e, cx) => this.refresh(cx), svg("mods/weekly-usage/refresh.svg").size(13)))
        .child(this.button(t, "usage-compact", isCompact() ? "Full view: one row each" : "Compact view: one line", () => toggleCompact(),
          svg(`mods/weekly-usage/${isCompact() ? "chevrons-up-down" : "chevrons-down-up"}.svg`).size(13))))
      .child(chevron);
  }

  render() {
    const t = theme();
    const now = Date.now();
    const rows = [["claude", "Claude"], ["fable", "Fable"], ["codex", "Codex"], ["copilot", "Copilot"]];
    const bars = this.readings();
    if (this.head) return this.renderHead(t, rows, bars);
    const base = v_flex().size_full().min_h(0).bg(t.chrome);
    if (narrow()) {
      // On the rail, under a tools row: skills, MCP and the bars one under the other, each in a
      // row as tall and a button as wide as the Settings and Add machine buttons below. (At the
      // compact height they stay in the tools row, the bars with them.)
      if (find(layout(), "usage-head")) {
        if (!railStack()) return base;
        const agent = focused()?.terminal ?? focused()?.agent ?? null;
        const mcp = shared("mcp-tree.count");
        const tool = (id, glyph, tip, mod) => h_flex().id(id).relative().w(32).h(28).flex_none().items_center().justify_center().rounded(8)
          .text_size(ts(13)).text_color(t.muted).cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground)).tooltip(tip)
          .on_click(() => openOverlay({ mod, kind: "dialog", props: { agent }, width: 560, height: 640 }))
          .child(glyph);
        return base.items_center()
          .child(tool("rail-skills", "◆", "Skills this agent has loaded", "skill-tree"))
          .child(tool("rail-mcp", "⬡", mcp ? `MCP: ${mcp.connected} of ${mcp.total} connected${mcp.failed ? `, ${mcp.failed} failed` : ""}` : "MCP servers this agent has", "mcp-tree")
            .when(!!mcp?.failed, (el) => el.child(div().absolute().top(5).right(5).size(6).rounded(3).bg(t.blocked))))
          .child(v_flex().id("rail-usage").w(32).h(28).flex_none().items_center().justify_center().gap(3).rounded(8).cursor_pointer()
            .hover((s) => s.bg(t.hover)).on_click(() => toggleOpen())
            .children(rows.map(([id, label]) => this.thin(t, id, label, bars[id]))));
      }
      return base.items_center().justify_center().gap(6)
        .children(rows.map(([id, label]) => this.thin(t, id, label, bars[id])));
    }
    if (isCompact()) {
      return base.child(h_flex().px(10).pt(4).pb(8).gap(4)
        .children(rows.map(([id, label]) => this.cell(t, id, label, bars[id]))));
    }
    return base.child(v_flex().px(8).pt(4).pb(8)
      .children(rows.map(([id, label]) => this.bar(t, id, label, bars[id], now))));
  }
}
