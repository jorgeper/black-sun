// Kebab-case names: pure logic, no Herdr imports, so
// `node --test mods/black-sun-rename/tests/*.test.js` runs it.

// A name in kebab-case: lower case, letters and digits, each run of anything else a single "-",
// none at either end. Apostrophes drop out ("don't" -> "dont"). "" when nothing is left.
export function kebab(s) {
  return String(s ?? "").toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
}

// The same while it is being typed: one "-" stays at the end, so a space just pressed shows as
// the "-" the next word will follow.
export function typing(s) {
  return String(s ?? "").toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+/, "");
}

// Where the cursor goes after `typing` rewrote `value`: after the same text it was after.
export function cursor(value, at) {
  return typing(String(value ?? "").slice(0, at)).length;
}
