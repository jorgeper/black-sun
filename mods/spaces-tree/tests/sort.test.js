// Run: node --test mods/spaces-tree/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { sortTabs, moves } from "../sort.js";

const claude = { key: "claude", name: "Claude Code", agent: true };
const codex = { key: "codex", name: "Codex", agent: true };
const zsh = { key: "shell", name: "zsh", agent: false };
const rows = [
  { tab: "t1", program: zsh, plain: true, at: 50 },
  { tab: "t2", program: codex, at: 10 },
  { tab: "t3", program: claude, at: 30 },
  { tab: "t4", program: codex, at: 40 },
];
const tabs = ["t1", "t2", "t3", "t4"];

test("most recent activity first", () => {
  assert.deepEqual(sortTabs(tabs, rows, "recent"), ["t1", "t4", "t3", "t2"]);
});

test("by type: agents by program name, plain terminals last, else as they were", () => {
  assert.deepEqual(sortTabs(tabs, rows, "type"), ["t3", "t2", "t4", "t1"]);
});

test("by type, then most recent within each type", () => {
  assert.deepEqual(sortTabs(tabs, rows, "type-recent"), ["t3", "t4", "t2", "t1"]);
});

test("a tab with several panes goes by its newest pane and its first pane's type", () => {
  const multi = [...rows, { tab: "t2", program: claude, at: 99 }];
  assert.deepEqual(sortTabs(tabs, multi, "recent"), ["t2", "t1", "t4", "t3"]);
});

test("tabs with no row (a space's placeholder) keep their places", () => {
  assert.deepEqual(sortTabs(["p", ...tabs], rows, "recent"), ["p", "t1", "t4", "t3", "t2"]);
  assert.deepEqual(sortTabs(["t1", "p", "t2"], rows.slice(0, 2), "type"), ["t2", "p", "t1"]);
});

test("rows with no time yet go last for recent", () => {
  const r = [{ tab: "a", program: zsh, plain: true, at: null }, { tab: "b", program: zsh, plain: true, at: 5 }];
  assert.deepEqual(sortTabs(["a", "b"], r, "recent"), ["b", "a"]);
});

test("moves: the tab.move steps (1-based) that turn one order into the other", () => {
  const apply = (order, steps) => {
    const o = [...order];
    for (const [id, index] of steps) { o.splice(o.indexOf(id), 1); o.splice(index - 1, 0, id); }
    return o;
  };
  assert.deepEqual(moves(tabs, tabs), []);
  for (const target of [["t4", "t3", "t2", "t1"], ["t2", "t1", "t3", "t4"], ["t1", "t4", "t2", "t3"]]) {
    assert.deepEqual(apply(tabs, moves(tabs, target)), target);
  }
});
