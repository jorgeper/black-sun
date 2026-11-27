// sidebar-menu's pure logic (no Herdr imports; `node --test mods/sidebar-menu/tests/*.test.js`).

// A space's menu: a new space, something new in this one (both open black-sun's "new" dialog,
// which asks what to start), rename, worktrees by the space's checkout, grid view, its tag, remove.
// git: "main" | "linked" | null; keyOf(action) -> the bound key or "".
// Items: { label, icon, key, gap? } with one of: create: true (a new space), add: <space> (a
// terminal or agent into it), rename: <space>, worktree: {...}, beside: true (the space's
// terminals into, or out of, the grid view), tags: <space> (the row of palette colors that
// tags it; not an item to pick with the keys), or cmd + args (an app command).
// beside: "all" when every terminal of the space is in the grid, "some" when not, null when it has none.
// archived: { count, shown } — the space's archived agents and terminals, and whether it shows
// them; with any, an item shows or hides them (archive: <space>).
export function spaceItems(git, space, keyOf, beside = null, archived = null) {
  return [
    { label: "New space", icon: "mods/workspace-chrome/plus.svg", create: true, key: keyOf("spaces-tree.create") },
    { label: "Add to space", icon: "icons/shell.svg", add: space, key: keyOf("spaces-tree.add") },
    { label: "Rename", icon: "mods/workspace-chrome/square-pen.svg", rename: space, key: keyOf("spaces-tree.rename-space"), gap: true },
    ...(git ? [
      { label: "New worktree", icon: "mods/workspace-chrome/git-branch.svg", worktree: { space, action: "new" }, key: "" },
      { label: "Open worktree", icon: "mods/workspace-chrome/git-branch.svg", worktree: { space, action: "open" }, key: "" },
    ] : []),
    ...(git === "linked" ? [{ label: "Remove worktree", icon: "mods/workspace-chrome/git-branch.svg", worktree: { space, action: "remove" }, key: "" }] : []),
    ...(beside ? [{ label: beside === "all" ? "Remove from grid view" : "Add to grid view", icon: "mods/side-by-side/grid.svg", beside: true, key: "" }] : []),
    ...(archived?.count ? [{ label: `${archived.shown ? "Hide" : "Show"} archived (${archived.count})`, icon: "mods/sidebar-menu/archive.svg", archive: space, key: "" }] : []),
    { tags: space },
    { label: "Remove", icon: "mods/workspace-chrome/x.svg", cmd: "space.close", args: { id: space }, key: keyOf("space.close"), gap: true },
  ];
}

// A space's sort menu (the sort button on its row in spaces-tree): each item sorts the space's
// agents and terminals once, by asking spaces-tree through shared "black-sun.sort" =
// { space, by, at } (spaces-tree's sort.js has the orders). Items: { label, icon, sort, key }.
export function sortItems(space) {
  return [
    { label: "Most recent activity", icon: "mods/workspace-chrome/clock.svg", sort: { space, by: "recent" }, key: "" },
    { label: "Type", icon: "icons/agent.svg", sort: { space, by: "type" }, key: "" },
    { label: "Type, then most recent", icon: "mods/spaces-tree/sort.svg", sort: { space, by: "type-recent" }, key: "" },
  ];
}

// black-sun's grid view, shared "black-sun.sbs" = { root, ... }: a tree of splits whose
// leaves are terminals; a split is { id, dir: "row" | "col", items } (the side-by-side mod's
// model.js has the whole shape). The terminals in it, in reading order.
const isSplit = (n) => !!n && typeof n === "object" && Array.isArray(n.items);
const leaves = (n) => (typeof n === "string" ? [n] : isSplit(n) ? n.items.flatMap(leaves) : []);
const ids = (n) => (isSplit(n) ? [n.id, ...n.items.flatMap(ids)] : []);

export function besideItems(state) {
  return leaves(state?.root);
}

// The state with these terminals added (at the grid's right edge: the end of a grid that is one
// row, else a column of their own beside the rest) or taken out (a split left with one item
// becomes that item). Everything else in it is kept.
export function besideWith(state, terminals, add) {
  const base = state && typeof state === "object" ? state : {};
  let root = typeof base.root === "string" || isSplit(base.root) ? base.root : null;
  if (!add) {
    const drop = (n) => {
      if (!isSplit(n)) return terminals.includes(n) ? null : n;
      const items = n.items.map(drop).filter((x) => x !== null);
      return items.length > 1 ? { ...n, items } : items[0] ?? null;
    };
    return { ...base, root: drop(root) };
  }
  for (const x of terminals) {
    if (leaves(root).includes(x)) continue;
    if (!root) root = x;
    else if (isSplit(root) && root.dir === "row") root = { ...root, items: [...root.items, x] };
    else root = { id: `n${ids(root).reduce((m, id) => Math.max(m, Number(/^n(\d+)$/.exec(id)?.[1] ?? 0)), 0) + 1}`, dir: "row", items: [root, x] };
  }
  return { ...base, root };
}
