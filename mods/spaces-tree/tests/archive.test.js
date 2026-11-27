// Run: node --test mods/spaces-tree/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, archive, isArchived, show, isShown, visible, archivedIn, prune } from "../archive.js";

test("archive and unarchive a terminal", () => {
  let s = archive(null, "t7");
  assert.equal(isArchived(s, "t7"), true);
  assert.deepEqual(archive(s, "t7").terminals, ["t7"]);
  s = archive(s, "t7", false);
  assert.equal(isArchived(s, "t7"), false);
});

test("a space hides its archived rows unless it shows them", () => {
  const rows = [{ address: "t1" }, { address: "t2" }, { address: "box/t3" }];
  let s = archive(archive(null, "t2"), "box/t3");
  assert.deepEqual(visible(rows, s, "sp1").map((a) => a.address), ["t1"]);
  assert.equal(archivedIn(rows, s), 2);
  s = show(s, "sp1");
  assert.equal(isShown(s, "sp1"), true);
  assert.deepEqual(visible(rows, s, "sp1").map((a) => a.address), ["t1", "t2", "box/t3"]);
  assert.deepEqual(visible(rows, s, "sp2").map((a) => a.address), ["t1"]);
  assert.equal(isShown(show(s, "sp1", false), "sp1"), false);
});

test("prune forgets gone terminals, but not those of a machine that is away", () => {
  const s = archive(archive(archive(null, "t1"), "t2"), "box/t3");
  const next = prune(s, new Set(["t1"]), (m) => m === null);
  assert.deepEqual(next.terminals, ["t1", "box/t3"]);
  assert.equal(prune(next, new Set(["t1"]), (m) => m === null), null);
});

test("normalize: anything odd is an empty state", () => {
  assert.deepEqual(normalize("x"), { terminals: [], shown: [] });
  assert.deepEqual(normalize({ terminals: [1, "t1"] }), { terminals: ["t1"], shown: [] });
});
