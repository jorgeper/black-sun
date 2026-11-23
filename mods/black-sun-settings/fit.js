// How tall black-sun's settings window opens, and how. It opens centered in the Herdr window
// (no `key`: Herdr would reopen a keyed window where it was last dropped, however near the bottom),
// at most SHARE of the window's height, so there is the same room above and below it. Pure (opening
// it is open-settings.js): the same file in black-sun-settings and spaces-tree, with tests in
// black-sun-settings.

export const SHARE = 0.84;
// Never shorter than this, in the overlay's px.
export const LEAST = 320;

// want: the height asked for, in the overlay's px (zoomed by `zoom` on screen). winHeight: the
// Herdr window's height in points (window.json bounds). Unknown window size: as asked.
export function fitHeight(want, { winHeight = null, zoom = 1 } = {}) {
  if (!(winHeight > 0)) return want;
  const z = zoom > 0 ? zoom : 1;
  return Math.max(LEAST, Math.min(want, Math.floor((winHeight * SHARE) / z)));
}

// The Herdr window's height in points from window.json's text, or null.
export function windowHeight(text) {
  try { const h = JSON.parse(text)?.bounds?.[3]; return typeof h === "number" ? h : null; } catch { return null; }
}
