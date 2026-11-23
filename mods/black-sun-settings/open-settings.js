// Opens black-sun's settings window: centered, fitted to the Herdr window (fit.js). The same file in
// black-sun-settings and spaces-tree (both open it).
import { openOverlay, closeOverlay, shared, setShared, readTextFile, appHome, settings } from "herdr";
import { fitHeight, windowHeight } from "./fit.js";

// The open settings window's overlay id, so opening it again replaces it rather than adding one.
const OPEN = "black-sun.settings-window";

// Opens the settings window, centered, `size` = [width, height] fitted to the Herdr window;
// the one already open (if any) closes first.
export async function openSettings([width, height]) {
  let text = null;
  try { text = await readTextFile(`${appHome()}/window.json`); } catch {}
  const was = shared(OPEN);
  if (was) { try { closeOverlay(was); } catch {} }
  const id = openOverlay({ mod: "black-sun-settings", kind: "window", width, height: fitHeight(height, { winHeight: windowHeight(text), zoom: settings()?.zoom }) });
  setShared(OPEN, id);
}
