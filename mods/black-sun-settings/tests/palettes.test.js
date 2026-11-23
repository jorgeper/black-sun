// Run: node --test mods/black-sun-settings/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { THEMES } from "../themes.js";
import { SIZE, BUILTIN, THEME_PALETTE, forTheme, themesOf, selectBuiltin, normalize, paletteName, current, select, duplicate, remove, rename, setColor, restore, nearest, toHsv, fromHsv } from "../palettes.js";

test("the built-in palettes: twenty-one, each with SIZE colors, no color twice in one, ids and names all different", () => {
  assert.equal(BUILTIN.length, 21);
  for (const p of BUILTIN) {
    assert.equal(p.colors.length, SIZE, p.name);
    assert.ok(p.colors.every((c) => /^#[0-9a-f]{6}$/.test(c)), p.name);
    assert.equal(new Set(p.colors).size, SIZE, p.name);
  }
  assert.equal(new Set(BUILTIN.map((p) => p.id)).size, 21);
  assert.equal(new Set(BUILTIN.map((p) => p.name)).size, 21);
});

test("normalize: nothing saved is the built-in palettes, the first selected; bad parts are fixed", () => {
  const s = normalize(undefined);
  assert.deepEqual([s.current, s.palettes.length, current(s).name], ["b1", 21, "Black Sun"]);
  s.palettes[0].colors[0] = "#000000"; // a copy: the built-in ones stay as they are
  assert.equal(BUILTIN[0].colors[0], "#5b8def");
  const t = normalize({ current: "gone", known: BUILTIN.map((p) => p.id), palettes: [{ id: "p1", name: 5, colors: ["#ABCDEF", "red"] }, { id: "p1" }, { name: "no id" }, null] });
  assert.deepEqual(t.palettes.map((p) => p.id), ["p1"]);
  assert.deepEqual([t.current, t.palettes[0].name, t.palettes[0].colors.length], ["p1", "", SIZE]);
  assert.deepEqual(t.palettes[0].colors.slice(0, 3), ["#abcdef", BUILTIN[0].colors[1], BUILTIN[0].colors[2]]);
  assert.equal(paletteName(t.palettes[0]), "Untitled palette");
});

test("select, duplicate, rename, setColor, remove", () => {
  let s = select(normalize(null), "b3");
  assert.equal(current(s).name, "Catppuccin");
  assert.equal(select(s, "nope"), s);
  let id;
  ({ state: s, id } = duplicate(s, "b3"));
  assert.deepEqual([id, s.current, s.palettes[3].name, s.palettes[3].colors], ["p1", "p1", "Catppuccin copy", BUILTIN[2].colors]);
  assert.equal(duplicate(s, "p1").id, "p2");
  s = setColor(rename(s, "p1", "Mine"), "p1", 2, "#112233");
  assert.deepEqual([current(s).name, current(s).colors[2], s.palettes[2].colors[2]], ["Mine", "#112233", BUILTIN[2].colors[2]]);
  assert.equal(setColor(s, "p1", 2, "blue"), s);
  assert.equal(setColor(s, "p1", SIZE, "#112233"), s);
  // Removing the selected one selects the one before it; the last one can't go.
  s = remove(s, "p1");
  assert.deepEqual([s.current, s.palettes.length], ["b3", 21]);
  assert.equal(remove(s, "b1").current, "b3");
  const one = { current: "b1", palettes: [normalize(null).palettes[0]] };
  assert.equal(remove(one, "b1"), one);
});

test("restore: the built-in palettes are back as they came; a person's own stay", () => {
  let s = duplicate(normalize(null), "b2").state;
  s = remove(setColor(s, "b1", 0, "#000000"), "b5");
  const r = restore(s);
  assert.deepEqual(r.palettes.map((p) => p.id), [...BUILTIN.map((p) => p.id), "p1"]);
  assert.deepEqual([r.palettes[0].colors[0], r.current], ["#5b8def", "p1"]);
});

test("nearest: the closest color's place", () => {
  const colors = BUILTIN[0].colors;
  assert.equal(nearest(colors, "#8b7cf6"), 7);
  assert.equal(nearest(colors, "#ff0000"), 5);
  assert.equal(nearest(colors, "junk"), 0);
});

test("toHsv, fromHsv: there and back", () => {
  assert.deepEqual(toHsv("#ff0000"), { h: 0, s: 100, v: 100 });
  assert.deepEqual(toHsv("#000000"), { h: 0, s: 0, v: 0 });
  assert.deepEqual(toHsv("#3366cc"), { h: 220, s: 75, v: 80 });
  assert.equal(fromHsv({ h: 220, s: 75, v: 80 }), "#3366cc");
  assert.equal(fromHsv({ h: 360, s: 100, v: 100 }), "#ff0000");
  assert.equal(fromHsv({ h: 120, s: 0, v: 50 }), "#808080");
  // Any palette color survives the trip within a step of rounding.
  for (const c of BUILTIN.flatMap((p) => p.colors)) {
    const back = fromHsv(toHsv(c));
    for (const i of [1, 3, 5]) assert.ok(Math.abs(parseInt(c.slice(i, i + 2), 16) - parseInt(back.slice(i, i + 2), 16)) <= 4, `${c} -> ${back}`);
  }
});

test("every theme comes with a built-in palette, and a palette knows its themes", () => {
  for (const t of THEMES) assert.ok(BUILTIN.some((p) => p.id === forTheme(t.id)), t.id);
  for (const id of Object.keys(THEME_PALETTE)) assert.ok(THEMES.some((t) => t.id === id), id);
  assert.equal(forTheme("graphite"), null);
  assert.deepEqual(themesOf("b2"), ["nord"]);
  assert.deepEqual(themesOf("b6"), ["solarized-dark", "solarized-light"]);
  assert.deepEqual(themesOf("b9"), []);
  assert.deepEqual(themesOf("p1"), []);
});

test("normalize: built-in palettes added since a state was saved join it once; removed ones stay removed", () => {
  const old = { current: "p1", palettes: [...normalize(null).palettes.slice(0, 15).filter((p) => p.id !== "b5"), { id: "p1", name: "Mine", colors: BUILTIN[0].colors }] };
  const s = normalize(old);
  assert.deepEqual(s.palettes.map((p) => p.id), [...BUILTIN.map((p) => p.id).filter((id) => id !== "b5"), "p1"]);
  assert.equal(s.current, "p1");
  const less = remove(s, "b16");
  assert.ok(!normalize(less).palettes.some((p) => p.id === "b16"));
  assert.ok(!normalize(duplicate(less, "b1").state).palettes.some((p) => p.id === "b16"));
  assert.ok(normalize(restore(less)).palettes.some((p) => p.id === "b16"));
});

test("selectBuiltin: a theme's palette selected, back after the built-in ones if it was removed", () => {
  let s = duplicate(normalize(null), "b1").state;
  assert.equal(selectBuiltin(s, "b18").current, "b18");
  s = remove(s, "b18");
  const r = selectBuiltin(s, "b18");
  assert.equal(r.current, "b18");
  assert.deepEqual(r.palettes.find((p) => p.id === "b18").colors, BUILTIN[17].colors);
  assert.equal(r.palettes.at(-1).id, "b18");
  assert.equal(selectBuiltin(s, "nope"), s);
});

test("Black Sun TUI's palette: the terminal's own colors, a grey in the highlight's usual place", () => {
  assert.equal(forTheme("tui"), "b21");
  const p = BUILTIN.find((x) => x.id === "b21");
  assert.equal(p.name, "Black Sun TUI");
  // Slot 11 is a grey as in Black Sun's palette, so a grey highlight stays grey.
  assert.equal(p.colors[11], "#818793");
  assert.equal(p.colors[7], "#b5a2ce");
  // Every color is one of the terminal's own (graphite's ANSI colors): both yellows, no blends.
  const ansi = ["#dc8c95", "#a6bd91", "#d8be87", "#96b2d7", "#b5a2ce", "#8cbdc3", "#818793",
    "#f0a5ad", "#bad5a2", "#ead2a1", "#b0cbef", "#cbb7e6", "#a4d5db"];
  for (const c of p.colors) assert.ok(ansi.includes(c), c);
  assert.ok(p.colors.includes("#d8be87") && p.colors.includes("#ead2a1"));
});
