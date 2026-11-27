// What black-sun's "new" dialog offers, and what each choice runs. No herdr imports: tested with Node.

// The name a new agent's tab starts with (spaces-tree's names.js: it is then auto-named).
export const NEW = "<new>";
// Sizes of the dialog: its width, a row, and everything that isn't a row (title, padding, hint).
export const WIDTH = 360;
export const ROW = 34;
export const CHROME = 86;

// The choices, in the order their numbers go: the terminal first, then each installed agent.
// agents: knownAgents()' list ({ key, name, icon, tint, run, installed }).
export function choices(agents) {
  const list = Array.isArray(agents) ? agents.filter((a) => a?.installed && Array.isArray(a.run)) : [];
  return [{ key: "terminal", name: "Terminal", terminal: true }, ...list.map((a) => ({ key: a.key, name: a.name, icon: a.icon, tint: a.tint, run: a.run }))];
}

// How many folders used lately the second step offers, each with its number.
export const RECENT = 5;

// How tall the dialog is for this many choices: room for the second step's rows (the folders and
// "choose another") at least; at most nine, the ones a number reaches, and it scrolls.
export const height = (count) => CHROME + Math.min(9, Math.max(RECENT + 1, count)) * ROW;

// The choice a key picks: "1" to "9" by place; null for anything else or a number past the end.
export function byKey(key, list) {
  return /^[1-9]$/.test(key) ? list[Number(key) - 1] ?? null : null;
}

// The choice after moving from `at` by `step` (arrow keys), going around at the ends.
export const moved = (at, step, count) => (count > 0 ? (at + step + count) % count : 0);

// The command a choice runs, as [name, args]. space: the space to add it to (an id), or null for
// a new space that starts with it. folder: where it starts, or null for Herdr's own choice.
// name: the new space's name, or null for Herdr's own; for an agent added to a space, its tab's
// name, or null for NEW (which lasts until the agent says what it is doing).
// machine: the machine a new space is made on, or null/"" for this computer (a tab is on its
// space's machine, so it never names one).
export function command(choice, space, folder = null, name = null, machine = null) {
  if (!choice) return null;
  const at = folder ? { folder } : {};
  if (space) return ["tab.new", choice.terminal ? { space, ...at } : { name: name || NEW, space, argv: choice.run, ...at }];
  const named = name ? { name } : {};
  const on = machine ? { machine } : {};
  return ["space.new", choice.terminal ? { ...named, ...at, ...on } : { ...named, tab: NEW, argv: choice.run, ...at, ...on }];
}

// The machines a new space can be made on, in the order their numbers go: this computer first,
// then each other machine whose layout can be changed now (machines()' "ready"), once.
// One row means there is nothing to ask.
export function machineRows(list) {
  const rows = [{ key: "", name: "This computer", machine: null }];
  for (const m of Array.isArray(list) ? list : []) {
    const name = m?.name;
    if (typeof name !== "string" || !name || m.layout !== "ready" || rows.some((r) => r.key === name)) continue;
    rows.push({ key: name, name, machine: name });
  }
  return rows;
}

// The row the machine step starts on: the machine used last ("" for this computer), else the first.
export function startAt(rows, last) {
  const i = rows.findIndex((r) => r.key === (last ?? ""));
  return i < 0 ? 0 : i;
}

// The name offered for a new space, or for an agent added to one: "temp-<n>", n the smallest
// from 1 that no open space (no tab of that space) has, whatever the letters' case.
export function tempName(names) {
  const taken = new Set((Array.isArray(names) ? names : []).map((x) => String(x ?? "").trim().toLowerCase()));
  for (let n = 1; ; n++) if (!taken.has(`temp-${n}`)) return `temp-${n}`;
}

// The new space's name: what was typed, or the offered one when nothing was.
// Space names are kebab-case, as every title in black-sun is (black-sun-rename's kebab.js is
// the same): lower case, letters and digits, each run of anything else a single "-".
export function kebab(s) {
  return String(s ?? "").toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
}
// The same while it is typed: one "-" stays at the end, where the next word will follow.
export function typing(s) {
  return String(s ?? "").toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+/, "");
}
export const spaceName = (typed, offered) => kebab(typed) || offered;

// A folder as written, without a slash at its end ("/" stays).
const clean = (f) => (typeof f === "string" && f.startsWith("/") ? f.replace(/\/+$/, "") || "/" : null);

// The folders the second step offers, most recently used first, RECENT at most: those picked
// here before (`stored`, newest first), then where the open terminals are (`cwds`, the focused
// one's first), each once.
export function recents(stored, cwds, n = RECENT) {
  const out = [];
  for (const f of [...(Array.isArray(stored) ? stored : []), ...(Array.isArray(cwds) ? cwds : [])]) {
    const c = clean(f);
    if (c && !out.includes(c)) out.push(c);
  }
  return out.slice(0, n);
}

// The stored list after `folder` was picked: it first, the rest after, 20 at most.
export function remember(stored, folder) {
  const c = clean(folder);
  const rest = (Array.isArray(stored) ? stored : []).map(clean).filter((f) => f && f !== c);
  return c ? [c, ...rest].slice(0, 20) : rest;
}

// A folder for showing: its name, and the folder it is in with the home folder as "~".
export function pretty(folder) {
  const short = folder.replace(/^\/(Users|home)\/[^/]+(?=\/|$)/, "~");
  if (short === "~" || short === "/") return { name: short, parent: "" };
  const i = short.lastIndexOf("/");
  return { name: short.slice(i + 1), parent: short.slice(0, i) || "/" };
}

// The second step's rows: each folder, then the row for another one: Finder's picker (`picker`:
// this computer, on a Mac), or a path typed in (`typed`: another machine, which has no picker).
export function places(folders, picker, typed = false) {
  return [...folders.map((folder) => ({ key: folder, folder })), ...(picker ? [{ key: "choose", choose: true }] : []), ...(typed ? [{ key: "type", type: true }] : [])];
}

// A path as typed, for RESOLVE: trimmed; nothing typed is the home folder.
export const typedPath = (s) => String(s ?? "").trim() || "~";

// Run as `sh -c RESOLVE sh <path>` on the machine the path is for: prints the folder it names
// ("~" and "~/…" are that machine's home; a relative path starts where sh does, its home), and
// fails when there is no such folder.
export const RESOLVE = 'p="$1"; case "$p" in "~") p="$HOME";; "~/"*) p="$HOME/${p#"~/"}";; esac; cd -- "$p" 2>/dev/null && pwd';

// What the folder picker (or RESOLVE) printed, as a folder: null when it was cancelled or printed nothing.
export function picked(out) {
  return clean(String(out ?? "").trim());
}
