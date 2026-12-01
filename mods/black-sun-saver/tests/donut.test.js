// Run: node --test mods/black-sun-saver/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { frame, colors, HUES, LEVELS } from "../donut.js";

test("a frame fits its grid and draws a donut's worth of cells", () => {
  const W = 90, H = 40, rows = frame(W, H, 0.5, 3);
  assert.equal(rows.length, H);
  let cells = 0;
  for (const runs of rows) {
    const width = runs.reduce((n, r) => n + r.skip + r.text.length, 0);
    assert.ok(width <= W);
    for (const r of runs) { assert.ok(r.color >= 0 && r.color < HUES * LEVELS); cells += r.text.length; }
  }
  assert.ok(cells > 400 && cells < W * H * 0.6, `cells: ${cells}`);
});

test("it turns: two moments differ", () => {
  assert.notDeepEqual(frame(60, 28, 0.5, 1), frame(60, 28, 0.5, 2));
});

test("the donut fits portrait windows instead of being clipped at the sides", () => {
  for (const time of [0, 1, 3, 8]) {
    const rows = frame(54, 40, 0.5, time);
    for (const runs of rows.filter((row) => row.length)) {
      assert.ok(runs[0].skip > 0);
      assert.ok(runs.reduce((width, run) => width + run.skip + run.text.length, 0) < 54);
    }
  }
});

test("colors: one per hue and level, as hex", () => {
  const c = colors("#17191d");
  assert.equal(c.length, HUES * LEVELS);
  assert.ok(c.every((x) => /^#[0-9a-f]{6}$/.test(x)));
  assert.equal(colors(undefined).length, HUES * LEVELS);
});
