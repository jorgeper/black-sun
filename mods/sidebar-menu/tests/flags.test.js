import test from "node:test";
import assert from "node:assert/strict";
import { flagged, toggleFlag } from "../flags.js";

test("flags toggle independently by full terminal address and survive reloading", () => {
  let state = toggleFlag(null, "t1");
  state = JSON.parse(JSON.stringify(toggleFlag(state, "remote/t1")));
  assert.equal(flagged(state, "t1"), true);
  assert.equal(flagged(state, "remote/t1"), true);
  assert.deepEqual(toggleFlag(state, "t1"), ["remote/t1"]);
});
