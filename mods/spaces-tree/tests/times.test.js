// Run: node --test mods/spaces-tree/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { duration, track, freshness, ageColor, mix } from "../times.js";

test("duration reads like the Agents list: <1m, minutes, hours, days", () => {
  assert.equal(duration(30000), "<1m");
  assert.equal(duration(5 * 60000), "5m");
  assert.equal(duration(3 * 3600000), "3h");
  assert.equal(duration(50 * 3600000), "2d");
});

test("track notes when each agent's status last changed (done counts as idle), seeded from its tab", () => {
  const changed = { t1: { s: "working", at: 100 }, gone: { s: "idle", at: 1 } };
  const list = [
    { address: "t1", tab: "a", status: "working" },
    { address: "t2", tab: "b", status: "done" },
    { address: "t3", tab: "c", status: "idle" },
  ];
  const seed = { b: 500 };
  const { changed: out, dirty } = track(changed, list, 1000, (a) => seed[a.tab] ?? null);
  assert.equal(dirty, true);
  assert.deepEqual(out.t1, { s: "working", at: 100 });
  assert.deepEqual(out.t2, { s: "idle", at: 500 });
  assert.deepEqual(out.t3, { s: "idle", at: 1000 });
  const again = track(out, [{ address: "t2", tab: "b", status: "idle" }], 2000, () => null);
  assert.equal(again.dirty, false);
  const moved = track(out, [{ address: "t2", tab: "b", status: "working" }], 3000, () => null);
  assert.deepEqual(moved.changed.t2, { s: "working", at: 3000 });
});

test("track forgets agents gone for 30 days", () => {
  const day = 86400000;
  const { changed } = track({ old: { s: "idle", at: 0 }, recent: { s: "idle", at: 20 * day } }, [{ address: "x", tab: "t", status: "idle" }], 31 * day, () => null);
  assert.deepEqual(Object.keys(changed).sort(), ["recent", "x"]);
});

test("freshness: 1 under a minute, 0 from a day, falling evenly on a log scale between", () => {
  const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
  assert.equal(freshness(0), 1);
  assert.equal(freshness(30000), 1);
  assert.equal(freshness(MIN), 1);
  assert.equal(freshness(DAY), 0);
  assert.equal(freshness(3 * DAY), 0);
  // An hour is a little over halfway down (log 60 / log 1440).
  assert.ok(Math.abs(freshness(HOUR) - (1 - Math.log(60) / Math.log(1440))) < 1e-9);
  assert.ok(freshness(2 * MIN) > freshness(31 * MIN) && freshness(31 * MIN) > freshness(2 * HOUR));
  assert.equal(freshness(undefined), 0);
  assert.equal(freshness(-5), 1);
});

test("mix and ageColor: the old color from a day, the fresh one under a minute, between on the log scale", () => {
  assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
  assert.equal(mix("#606060ff", "#e0e0e0", 0), "#606060");
  const old = "#303030", fresh = "#f0f0f0";
  assert.equal(ageColor(24 * 3600000, old, fresh), old);
  assert.equal(ageColor(0, old, fresh), fresh);
  assert.equal(ageColor(undefined, old, fresh), old);
  assert.equal(ageColor(3600000, old, fresh), mix(old, fresh, freshness(3600000)));
});
