// Moving an agent or terminal to another space by dragging its sidebar row onto that space's box.
// Herdr has no command for it, but a terminal shows where its labels say (herdr.space, herdr.tab):
// terminal.park takes its pane away (it keeps running), then `hc label` gives it the other space
// and a tab id Herdr doesn't know yet, which Herdr makes into a new tab there (and turns core keep
// back on). Pure, with tests; main.js runs it.

// Only on this computer: labels hold ids local to their machine.
export function canMove(address, from, to) {
  if (!address || address.includes("/") || !from || !to || from.id === to.id) return false;
  return !from.machine && !to.machine;
}

// The space a drop over `overId`'s box would move the row to, or null.
export function dropTarget(address, fromId, overId, spaces) {
  const from = spaces.find((s) => s.id === fromId), to = spaces.find((s) => s.id === overId);
  return canMove(address, from, to) ? to.id : null;
}

// A tab id in Herdr's shape: "tb" and 32 hex digits.
export function newTabId(random = Math.random) {
  let out = "tb";
  for (let i = 0; i < 32; i++) out += Math.floor(random() * 16).toString(16);
  return out;
}

// hc's arguments putting the terminal in that space's new tab.
export const labelArgs = (address, space, tab) => ["label", address, `herdr.space=${space}`, `herdr.tab=${tab}`];

// Parked: its labels have no tab any more.
export const parked = (labels) => !!labels && typeof labels === "object" && !labels["herdr.tab"];

// What the new tab takes from the old one. Alone in its tab, the terminal was the tab: the new one
// gets its name (unless it had none: Herdr's number) and the names spaces-tree remembers for it
// (localStorage agent-names.given, by tab id), so sync carries on as before. One of several
// panes: the old tab keeps its name, and the moved one starts fresh.
export function carryOver({ oldTab, newTab, name, alone, given }) {
  if (!alone) return { rename: null, given };
  const rename = name && !/^(tb)?\d+$/.test(name) ? name : null;
  if (!given?.[oldTab]) return { rename, given };
  const { [oldTab]: was, ...rest } = given;
  return { rename, given: { ...rest, [newTab]: was } };
}
