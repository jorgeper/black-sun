// Archived agents and terminals: hidden from their space's list (still running) until the space's
// menu shows them again. Shared "black-sun.archived" = { terminals: [address…], shown: [space id…] }:
// sidebar-menu writes it (Archive on a row's menu, Show archived on a space's), spaces-tree
// reads it. The same file is in both mods (a mod can't import another's files). Pure.
export const KEY = "black-sun.archived";

export function normalize(state) {
  const list = (x) => (Array.isArray(x) ? x.filter((v) => typeof v === "string") : []);
  return { terminals: list(state?.terminals), shown: list(state?.shown) };
}

const flip = (list, x, on) => (on ? (list.includes(x) ? list : [...list, x]) : list.filter((v) => v !== x));

export const isArchived = (state, address) => normalize(state).terminals.includes(address);
export const archive = (state, address, on = true) => { const s = normalize(state); return { ...s, terminals: flip(s.terminals, address, on) }; };
export const isShown = (state, space) => normalize(state).shown.includes(space);
export const show = (state, space, on = true) => { const s = normalize(state); return { ...s, shown: flip(s.shown, space, on) }; };

// The rows of a space to list: archived ones only while the space shows them.
export function visible(rows, state, space) {
  const s = normalize(state);
  return s.shown.includes(space) ? rows : rows.filter((a) => !s.terminals.includes(a.address));
}

// How many of a space's rows are archived.
export const archivedIn = (rows, state) => rows.filter((a) => normalize(state).terminals.includes(a.address)).length;

// Forget terminals that are gone. `live`: every terminal address Herdr knows now; `ready(machine)`:
// whether that machine's terminals are known now (a machine away keeps its archived ones).
export function prune(state, live, ready) {
  const s = normalize(state);
  const keep = s.terminals.filter((a) => live.has(a) || !ready(a.includes("/") ? a.split("/")[0] : null));
  return keep.length === s.terminals.length ? null : { ...s, terminals: keep };
}
