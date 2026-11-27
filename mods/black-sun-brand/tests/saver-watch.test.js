// Run: node --test mods/black-sun-brand/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { due, idleSeconds } from "../saver-watch.js";

test("due: on by default after 5 idle minutes, never when off", () => {
  assert.equal(due({}, 299), false);
  assert.equal(due({}, 300), true);
  assert.equal(due({ saverMinutes: 1 }, 61), true);
  assert.equal(due({ saver: false, saverMinutes: 1 }, 9999), false);
  assert.equal(due({}, NaN), false);
});

test("idleSeconds reads ioreg's HIDIdleTime", () => {
  assert.equal(idleSeconds('    | |   "HIDIdleTime" = 2500000000\n'), 2.5);
  assert.ok(Number.isNaN(idleSeconds("nothing")));
});
