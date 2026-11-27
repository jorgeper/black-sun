// Run: node --test mods/sidebar-menu/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { spaceItems, besideItems, besideWith } from "../model.js";

const keys = { "spaces-tree.create": "cmd-s", "spaces-tree.add": "cmd-n", "spaces-tree.rename-space": "shift-f2" };
const keyOf = (a) => keys[a] ?? "";

test("spaceItems: New space, Add to space, Rename, the worktree items, Remove, each with its key", () => {
  const all = spaceItems("main", "s1", keyOf);
  // The row of palette colors that tags the space sits just above Remove.
  assert.deepEqual(all.at(-2), { tags: "s1" });
  const items = all.filter((i) => !i.tags);
  assert.deepEqual(items.map((i) => i.label), ["New space", "Add to space", "Rename", "New worktree", "Open worktree", "Remove"]);
  const [create, add, rename, worktree, , remove] = items;
  assert.deepEqual([create.create, create.key], [true, "cmd-s"]);
  assert.deepEqual([add.add, add.key], ["s1", "cmd-n"]);
  // Rename opens black-sun's rename dialog for the space (no app command of its own).
  assert.deepEqual([rename.rename, rename.cmd, rename.key, rename.gap], ["s1", undefined, "shift-f2", true]);
  assert.deepEqual(worktree, { label: "New worktree", icon: "mods/workspace-chrome/git-branch.svg", worktree: { space: "s1", action: "new" }, key: "" });
  assert.deepEqual([remove.cmd, remove.args, remove.gap], ["space.close", { id: "s1" }, true]);
  // No agents listed one by one, and no tags listed one by one (the color row picks one).
  assert.ok(items.every((i) => !i.header && !i.agent && !("tag" in i)));
});

test("spaceItems: worktree items follow the space's checkout", () => {
  const labels = (git) => spaceItems(git, "s1", keyOf).map((i) => i.label);
  assert.ok(!labels(null).includes("New worktree"));
  assert.ok(labels("linked").includes("Remove worktree"));
  assert.ok(!labels("main").includes("Remove worktree"));
});

test("spaceItems: a space with terminals can go into, or out of, grid view", () => {
  const label = (beside) => spaceItems(null, "s1", keyOf, beside).find((i) => i.beside)?.label ?? null;
  assert.equal(label(null), null);
  assert.equal(label("some"), "Add to grid view");
  assert.equal(label("all"), "Remove from grid view");
});

test("besideItems, besideWith: terminals join at the grid's right edge, or leave; the rest of the state is kept", () => {
  assert.deepEqual(besideItems(undefined), []);
  let s = besideWith(undefined, ["t1", "t2"], true);
  assert.deepEqual(s, { root: { id: "n1", dir: "row", items: ["t1", "t2"] } });
  assert.deepEqual(besideWith({ on: true, root: "t1" }, ["t1"], true), { on: true, root: "t1" });
  // A grid that is a column: the new ones are beside it, in a row around it.
  const col = { id: "n4", dir: "col", items: ["t1", { id: "n2", dir: "row", items: ["t2", "t5"] }] };
  s = besideWith({ on: true, root: col }, ["t2", "t3"], true);
  assert.deepEqual(s, { on: true, root: { id: "n5", dir: "row", items: [col, "t3"] } });
  assert.deepEqual(besideItems(s), ["t1", "t2", "t5", "t3"]);
  assert.deepEqual(besideWith(s, ["t5", "t3"], false), { on: true, root: { id: "n4", dir: "col", items: ["t1", "t2"] } });
  assert.deepEqual(besideWith(s, ["t1", "t2", "t5", "t3"], false), { on: true, root: null });
});


test("the sort menu asks spaces-tree for each order", async () => {
  const { sortItems } = await import("../model.js");
  const items = sortItems("sp1");
  assert.deepEqual(items.map((i) => i.sort.by), ["recent", "type", "type-recent"]);
  assert.ok(items.every((i) => i.sort.space === "sp1" && i.label && i.icon));
});

test("a space with archived rows offers to show or hide them", async () => {
  const { spaceItems } = await import("../model.js");
  const none = () => "";
  assert.equal(spaceItems(null, "sp1", none).some((i) => i.archive), false);
  assert.equal(spaceItems(null, "sp1", none, null, { count: 0, shown: false }).some((i) => i.archive), false);
  assert.equal(spaceItems(null, "sp1", none, null, { count: 2, shown: false }).find((i) => i.archive).label, "Show archived (2)");
  assert.equal(spaceItems(null, "sp1", none, null, { count: 2, shown: true }).find((i) => i.archive).label, "Hide archived (2)");
});
