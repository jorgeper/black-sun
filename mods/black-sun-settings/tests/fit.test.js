// Run: node --test mods/black-sun-settings/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fitHeight, windowHeight, SHARE, LEAST } from "../fit.js";

test("fitHeight: as tall as asked when it fits in SHARE of the window (centered, room above and below)", () => {
  assert.equal(fitHeight(500, { winHeight: 929, zoom: 1 }), 500);
});

test("fitHeight: no taller than SHARE of the window, in the overlay's own (zoomed) px", () => {
  assert.equal(SHARE, 0.84);
  assert.equal(fitHeight(860, { winHeight: 929, zoom: 1.1 }), Math.floor((929 * SHARE) / 1.1));
});

test("fitHeight: never under LEAST, and as asked when the window's size isn't known", () => {
  assert.equal(fitHeight(860, { winHeight: 200, zoom: 1 }), LEAST);
  assert.equal(fitHeight(860, { winHeight: null, zoom: 1.1 }), 860);
  assert.equal(fitHeight(860, undefined), 860);
});

test("windowHeight: the Herdr window's height from window.json's bounds, or null", () => {
  assert.equal(windowHeight('{"bounds": [0, 33, 1492, 929]}'), 929);
  assert.equal(windowHeight("not json"), null);
  assert.equal(windowHeight(null), null);
});

test("the copies of fit.js and open-settings.js in spaces-tree are the same", () => {
  for (const file of ["fit.js", "open-settings.js"]) {
    const read = (mod) => readFileSync(new URL(`../../${mod}/${file}`, import.meta.url), "utf8");
    assert.equal(read("spaces-tree"), read("black-sun-settings"), file);
  }
});
