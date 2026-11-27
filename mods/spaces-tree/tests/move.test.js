// Run: node --test mods/spaces-tree/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { canMove, newTabId, labelArgs, parked, carryOver, dropTarget } from "../move.js";

const A = { id: "spA", machine: null }, B = { id: "spB" }, R = { id: "spR", machine: "box" };

test("canMove: a terminal on this computer, to another space on this computer", () => {
  assert.equal(canMove("t7", A, B), true);
  assert.equal(canMove("t7", A, A), false); // where it is already
  assert.equal(canMove("box/t7", R, B), false); // another machine's terminal, to this computer
  assert.equal(canMove("t7", A, R), false); // to another machine's space
  assert.equal(canMove("t7", A, null), false);
  assert.equal(canMove("", A, B), false);
});

test("newTabId: Herdr's shape, tb and 32 hex digits, a new one each time", () => {
  const ids = new Set(Array.from({ length: 50 }, () => newTabId()));
  assert.equal(ids.size, 50);
  for (const id of ids) assert.match(id, /^tb[0-9a-f]{32}$/);
  assert.equal(newTabId(() => 0), "tb" + "0".repeat(32));
});

test("labelArgs: hc's label command putting the terminal in that space's new tab", () => {
  assert.deepEqual(labelArgs("t7", "spB", "tbX"), ["label", "t7", "herdr.space=spB", "herdr.tab=tbX"]);
});

test("parked: no tab label any more (terminal.park took its pane)", () => {
  assert.equal(parked({ where: "docs / x" }), true);
  assert.equal(parked({ "herdr.space": "spA", "herdr.tab": "tb1" }), false);
  assert.equal(parked(null), false);
});

test("carryOver: alone in its tab, the new tab gets its name and its remembered names", () => {
  const given = { tbOld: { tab: "fix-login", row: "fix-the-login-bug", by: "sync" }, other: { tab: "x" } };
  const r = carryOver({ oldTab: "tbOld", newTab: "tbNew", name: "fix-login", alone: true, given });
  assert.equal(r.rename, "fix-login");
  assert.deepEqual(r.given.tbNew, given.tbOld);
  assert.equal("tbOld" in r.given, false);
  assert.deepEqual(r.given.other, given.other);
  assert.equal(given.tbOld.tab, "fix-login", "the old map is left as it was");
  // An unnamed tab (Herdr's number) stays unnamed.
  assert.equal(carryOver({ oldTab: "tbOld", newTab: "tbNew", name: "3", alone: true, given: {} }).rename, null);
  assert.equal(carryOver({ oldTab: "tbOld", newTab: "tbNew", name: "", alone: true, given: {} }).rename, null);
  // One of several panes: its tab keeps its name; the moved one starts fresh.
  const some = carryOver({ oldTab: "tbOld", newTab: "tbNew", name: "fix-login", alone: false, given });
  assert.equal(some.rename, null);
  assert.equal(some.given, given);
});

test("dropTarget: the space box under the pointer, when the dragged row may move there", () => {
  const spaces = [A, B, R];
  assert.equal(dropTarget("t7", "spA", "spB", spaces), "spB");
  assert.equal(dropTarget("t7", "spA", "spA", spaces), null); // its own space
  assert.equal(dropTarget("t7", "spA", null, spaces), null); // not over a box
  assert.equal(dropTarget("t7", "spA", "spR", spaces), null); // another machine's
  assert.equal(dropTarget("t7", "spA", "gone", spaces), null);
});

test("canMove: between two spaces on the same other machine, not across machines", () => {
  const R1 = { id: "box/sp1", machine: "box" }, R2 = { id: "box/sp2", machine: "box" }, O = { id: "far/sp3", machine: "far" };
  assert.equal(canMove("box/t7", R1, R2), true);
  assert.equal(canMove("box/t7", R1, O), false);
  assert.equal(canMove("far/t7", R1, R2), false); // its address names another machine
  assert.equal(canMove("t7", R1, R2), false);
});

test("labelArgs: another machine's labels hold that machine's own ids", () => {
  assert.deepEqual(labelArgs("box/t7", "box/sp2", "tbX"), ["label", "box/t7", "herdr.space=sp2", "herdr.tab=tbX"]);
});

test("tabRef: the new tab's id as Herdr's spaces() shows it", async () => {
  const { tabRef } = await import("../move.js");
  assert.equal(tabRef("t7", "tbX"), "tbX");
  assert.equal(tabRef("box/t7", "tbX"), "box/tbX");
});
