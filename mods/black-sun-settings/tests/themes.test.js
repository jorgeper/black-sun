// Run: node --test mods/black-sun-settings/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { THEMES, BLACK_SUN, herdrName, fileText, strip, showing, withAppearance, mix, panels } from "../themes.js";

const hex = /^#[0-9a-f]{6}$/;
const lightness = (c) => [1, 3, 5].reduce((n, i) => n + parseInt(c.slice(i, i + 2), 16), 0) / 3;

test("every theme has a name of its own, and Black Sun comes first", () => {
  assert.equal(THEMES[0], BLACK_SUN);
  assert.equal(new Set(THEMES.map((t) => t.id)).size, THEMES.length);
  assert.equal(new Set(THEMES.map((t) => t.name)).size, THEMES.length);
  for (const id of ["monokai", "dracula", "gruvbox-dark", "anthropic-light", "anthropic-dark"]) assert.ok(THEMES.some((t) => t.id === id), id);
});

test("a theme's file is what Herdr reads: lowercase #rrggbb colors and 16 terminal colors", () => {
  for (const t of THEMES.filter((x) => x.file)) {
    const f = JSON.parse(fileText(t));
    for (const key of ["background", "foreground", "selection", "cursor"]) assert.match(f[key], hex, `${t.id} ${key}`);
    assert.equal(f.ansi.length, 16, t.id);
    for (const c of f.ansi) assert.match(c, hex, t.id);
    for (const c of Object.values(f.colors)) assert.match(c, hex, t.id);
  }
});

test("dark themes have a dark background and light text; light ones the other way", () => {
  for (const t of THEMES.filter((x) => x.file)) {
    assert.equal(lightness(t.file.background) < 128, t.dark, t.id);
    assert.equal(lightness(t.file.foreground) > lightness(t.file.background), t.dark, t.id);
  }
});

test("Black Sun is Herdr's graphite and has no file; the others are named after black-sun", () => {
  assert.equal(herdrName(BLACK_SUN), "graphite");
  assert.equal(fileText(BLACK_SUN), null);
  assert.equal(herdrName(THEMES.find((t) => t.id === "gruvbox-dark")), "black-sun-gruvbox-dark");
});

test("every theme shows as nine colors", () => {
  for (const t of THEMES) {
    assert.equal(strip(t).length, 9, t.id);
    for (const c of strip(t)) assert.match(c, hex, t.id);
  }
});

test("the theme showing is the one Herdr names", () => {
  assert.equal(showing("black-sun-dracula"), "dracula");
  assert.equal(showing("graphite"), "black-sun");
  // One of Herdr's own, or a person's: none of these.
  assert.equal(showing("paper"), null);
  assert.equal(showing(undefined), null);
});

test("panels take the theme's tint: bars a step back from the terminals, menus a step forward", () => {
  assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
  assert.equal(mix("#102030", "#102030", 0.7), "#102030");
  for (const t of THEMES.filter((x) => x.file)) {
    const c = t.file.colors, bg = t.file.background;
    assert.deepEqual(c, panels(bg, c.foreground, t.dark, c.accent), t.id);
    assert.equal(c.background, bg, t.id);
    assert.ok(lightness(c.chrome) < lightness(bg), `${t.id} chrome`);
    assert.ok(lightness(c.canvas) < lightness(bg), `${t.id} canvas`);
    assert.ok(lightness(c.popover) > lightness(bg), `${t.id} popover`);
    // Text reads: well apart from what it is on, and the fainter kinds in between.
    assert.ok(Math.abs(lightness(c.foreground) - lightness(c.chrome)) > 90, `${t.id} text`);
    assert.ok(Math.abs(lightness(c.dim) - lightness(c.chrome)) > 35, `${t.id} dim`);
  }
});

test("picking a theme of the other lightness sets the appearance, keeping the other settings", () => {
  const text = '{\n  "zoom": 1.1,\n  "appearance": "dark"\n}\n';
  assert.equal(withAppearance(text, true, true), null);
  assert.equal(withAppearance(text, false, true), '{\n  "zoom": 1.1,\n  "appearance": "light"\n}\n');
  // The rest of the file is left as written (1.0 stays 1.0).
  assert.equal(withAppearance('{ "contrast": 1.0, "appearance":"light" }', true, false), '{ "contrast": 1.0, "appearance":"dark" }');
  assert.deepEqual(JSON.parse(withAppearance(text, false, true)), { zoom: 1.1, appearance: "light" });
  assert.deepEqual(JSON.parse(withAppearance('{"zoom": 2}', true, false)), { zoom: 2, appearance: "dark" });
  assert.deepEqual(JSON.parse(withAppearance(null, false, true)), { appearance: "light" });
  assert.equal(withAppearance("not json", false, true), null);
});
