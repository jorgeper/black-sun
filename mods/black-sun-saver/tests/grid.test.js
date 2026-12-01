import { test } from "node:test";
import assert from "node:assert/strict";
import { grid } from "../grid.js";

test("scene detail stays bounded on tall and high-resolution displays", () => {
  for (const koi of [false, true]) {
    for (const size of [{ width: 900, height: 1300 }, { width: 7680, height: 4320 }]) {
      for (const zoom of [0.5, 1, 1.2, 3]) {
        const cells = grid(size, koi, zoom);
        assert.ok(cells.columns <= (koi ? 320 : 160));
        assert.ok(cells.rows <= (koi ? 160 : 40));
        assert.ok(cells.columns * cells.cell <= size.width / zoom);
        assert.ok(cells.rows * cells.lineHeight <= size.height / zoom);
      }
    }
  }
});

test("zoomed measurements use logical sizes without changing scene detail", () => {
  assert.deepEqual(grid({ width: 1080, height: 1560 }, true, 1.2), grid({ width: 900, height: 1300 }, true));
  assert.equal(grid(null, false), null);
  assert.equal(grid({ width: 0, height: 800 }, false), null);
});

test("a wide window keeps koi characters small instead of enlarging them to fill 216 columns", () => {
  const cells = grid({ width: 2203.5, height: 1376.5 }, true, 1.2);
  assert.ok(cells.fontSize < 10, `font size: ${cells.fontSize}`);
  assert.ok(cells.columns >= 300);
});
