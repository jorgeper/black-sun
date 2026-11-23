// Text sizes, as black-sun draws them. Under Black Sun TUI (black-sun-settings' theme in the
// terminal's own colors, with the terminals' font) every text is one size, the terminals', as in a
// TUI; under any other theme each text keeps the size it is given. The same file in each of
// black-sun's mods (a mod imports only from its own folder).
import { settings } from "herdr";

export const ts = (n) => (settings()?.theme === "black-sun-tui" ? (settings()?.font_size ?? 14) : n);
