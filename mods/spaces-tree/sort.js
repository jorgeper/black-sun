// Sorting a space's agents and terminals once, from the sort button on its row (sidebar-menu's
// sort menu asks through shared "black-sun.sort" = { space, by, at }). The rows go by their tabs,
// so the tab bar and the ⌘ numbers follow: Herdr's tab.move puts each tab in its place. Pure.

// by: "recent" (most recent activity first: the time at the right of each row), "type" (agents
// by their program's name, then plain terminals; otherwise as they were), "type-recent" (by
// type, the most recent first within each).
export const SORTS = ["recent", "type", "type-recent"];

// tabs: the space's tab ids in order. rows: its rows, { tab, program, plain, at } (at: when it
// last changed, ms, or null). A tab is as recent as its newest row and of its first row's type.
// Tabs with no row (the placeholder of a space that stays when empty) keep their places.
export function sortTabs(tabs, rows, by) {
  const info = new Map();
  for (const r of rows) {
    const i = info.get(r.tab);
    if (!i) info.set(r.tab, { at: r.at ?? -Infinity, type: typeKey(r) });
    else i.at = Math.max(i.at, r.at ?? -Infinity);
  }
  const listed = tabs.filter((id) => info.has(id));
  const place = new Map(listed.map((id, n) => [id, n]));
  const recent = (a, b) => info.get(b).at - info.get(a).at;
  const type = (a, b) => (info.get(a).type < info.get(b).type ? -1 : info.get(a).type > info.get(b).type ? 1 : 0);
  const cmp = by === "recent" ? recent : by === "type" ? type : (a, b) => type(a, b) || recent(a, b);
  const sorted = [...listed].sort((a, b) => cmp(a, b) || place.get(a) - place.get(b));
  let k = 0;
  return tabs.map((id) => (info.has(id) ? sorted[k++] : id));
}

// Agents first, by their program's name; plain terminals after them.
function typeKey(r) {
  const plain = r.plain || r.program?.agent === false;
  return `${plain ? 1 : 0}:${(r.program?.name ?? "").toLowerCase()}`;
}

// The tab.move steps, [id, 1-based index], that turn `order` into `target`, in turn.
export function moves(order, target) {
  const o = [...order], out = [];
  target.forEach((id, i) => {
    const from = o.indexOf(id);
    if (from === i || from < 0) return;
    out.push([id, i + 1]);
    o.splice(i, 0, o.splice(from, 1)[0]);
  });
  return out;
}
