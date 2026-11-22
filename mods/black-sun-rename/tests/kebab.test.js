// Run: node --test mods/black-sun-rename/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { kebab, typing, cursor } from "../kebab.js";

test("kebab: lower case, one dash between words, none at the ends", () => {
  assert.equal(kebab("Fix Login Bug"), "fix-login-bug");
  assert.equal(kebab("  house   remodel  "), "house-remodel");
  assert.equal(kebab("Publish yat-yat alpha.15 release"), "publish-yat-yat-alpha-15-release");
  assert.equal(kebab("snake_case & stuff!"), "snake-case-stuff");
  assert.equal(kebab("don't stop"), "dont-stop");
  assert.equal(kebab("Año 日本"), "año-日本");
  assert.equal(kebab("---"), "");
  assert.equal(kebab(null), "");
});

test("kebab leaves a kebab-case name as it is", () => {
  for (const s of ["fix-login-bug", "temp-1", "a"]) assert.equal(kebab(s), s);
});

test("typing: a space just pressed shows as the dash the next word follows", () => {
  assert.equal(typing("fix "), "fix-");
  assert.equal(typing("fix l"), "fix-l");
  assert.equal(typing("Fix  "), "fix-");
  assert.equal(typing(" fix"), "fix");
  assert.equal(typing("fix-"), "fix-");
  assert.equal(typing(typing("Fix Login ")), typing("Fix Login "));
});

test("cursor stays after the text it was after", () => {
  assert.equal(cursor("fix ", 4), 4);
  assert.equal(cursor("fix  login", 5), 4);
  assert.equal(cursor(" fix", 1), 0);
  assert.equal(cursor("Fix Login", 3), 3);
});
