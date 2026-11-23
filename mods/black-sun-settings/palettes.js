// black-sun's color palettes: pure logic (no Herdr imports; `node --test mods/black-sun-settings/tests/*.test.js`).
//
// Shared state "black-sun.palettes": { current, palettes: [{ id, name, colors }] }. Every palette has
// SIZE colors. One is selected (`current`), and every color picked anywhere in black-sun's settings
// (a tag's, the highlight) is one of its colors, remembered by its place in the palette (its slot),
// so selecting another palette, or changing a color, recolors them all (main.js does that, with
// tags.js recolor()). The built-in ones have ids b1, b2, ...; ones a person makes, p1, p2, ...
// Every theme (themes.js) comes with one of the built-in palettes (THEME_PALETTE), in colors that
// go with it. `known`: the built-in ids this state has been offered, so one added in a later
// version shows up once, and one a person removed stays removed.

export const KEY = "black-sun.palettes";
export const SIZE = 12;
const HEX = /^#[0-9a-f]{6}$/i;

const P = (id, name, colors) => ({ id, name, colors: colors.split(" ").map((c) => `#${c}`) });
export const BUILTIN = [
  P("b1", "Black Sun", "5b8def 22a99a 3fae6a d4a72c e3814f e5534b d9649a 8b7cf6 6e7ff3 4fb3d9 a3b34a 8a94a6"),
  P("b2", "Nord", "bf616a d08770 ebcb8b a3be8c 8fbcbb 88c0d0 81a1c1 5e81ac b48ead d8dee9 4c566a e5e9f0"),
  P("b3", "Catppuccin", "f38ba8 fab387 f9e2af a6e3a1 94e2d5 89dceb 74c7ec 89b4fa b4befe cba6f7 f5c2e7 f2cdcd"),
  P("b4", "Dracula", "ff5555 ffb86c f1fa8c 50fa7b 8be9fd 6272a4 bd93f9 ff79c6 ff9580 9aedfe caa9fa f8f8f2"),
  P("b5", "Gruvbox", "fb4934 fe8019 fabd2f b8bb26 8ec07c 83a598 d3869b cc241d d79921 98971a 458588 b16286"),
  P("b6", "Solarized", "dc322f cb4b16 b58900 859900 2aa198 268bd2 6c71c4 d33682 93a1a1 657b83 eee8d5 586e75"),
  P("b7", "Tokyo Night", "f7768e ff9e64 e0af68 9ece6a 73daca 2ac3de 7dcfff 7aa2f7 bb9af7 c0caf5 565f89 b4f9f8"),
  P("b8", "Rosé Pine", "eb6f92 f6c177 ebbcba 31748f 9ccfd8 c4a7e7 ea9a97 3e8fb0 e0def4 908caa 6e6a86 56949f"),
  // One hue and its neighbors, light to dark.
  P("b9", "Violet Hour", "3b2f8f 4c3db3 5f4fd1 7462e0 8b7cf6 a093f8 b5abfa cac3fb 6e7ff3 5b8def 7aa7f5 9cc0f8"),
  P("b10", "Sunset", "ffd166 ffb84d ff9f43 ff8552 f76c5e ef5d73 e05780 c9518f a84a9c 8548a8 6247aa 4a3f9f"),
  P("b11", "Ocean", "0b4f6c 136f8a 1a8fa8 20a4b8 2ec4b6 5fd3bc 8ee3c8 3a86c8 4f6fd0 6b5bd2 9bd1e5 cbe9f2"),
  P("b12", "Forest", "2d6a4f 40916c 52b788 74c69d 95d5b2 b7b84a d4a373 bc6c25 99582a 6f4e37 a3b18a 588157"),
  P("b13", "Pastel", "ffadad ffd6a5 fdffb6 caffbf 9bf6ff a0c4ff bdb2ff ffc6ff f1c0e8 b9fbc0 98f5e1 8eecf5"),
  P("b14", "Neon", "ff006e fb5607 ffbe0b 8338ec 3a86ff 06d6a0 00f5d4 f15bb5 9b5de5 fee440 00bbf9 ef476f"),
  // Opposites on the wheel: blues against oranges, with two greens between.
  P("b15", "Blue & Orange", "1d4e89 2a6fb0 3f8fd2 6aaee0 9bcbee f4a259 f28c28 e76f51 d1495b bc4b51 8cb369 5b8e7d"),
  // The palettes of the themes that had none: each theme's own colors.
  P("b16", "Monokai", "f92672 fd971f e6db74 a6e22e a1efe4 66d9ef ae81ff fd5ff0 e69f66 86b42b cfcfc2 75715e"),
  // Gruvbox's darker colors, for its light background.
  P("b17", "Gruvbox Light", "9d0006 af3a03 b57614 79740e 427b58 076678 8f3f71 cc241d d65d0e d79921 458588 b16286"),
  P("b18", "One Dark", "e06c75 d19a66 e5c07b 98c379 56b6c2 61afef c678dd be5046 528bff abb2bf 7f848e 5c6370"),
  P("b19", "Anthropic Dark", "d97757 d1675a d4a27f e3c39f a3bd82 788c5d 8fb8ae 6a9bcc cbcadb c46686 d98aa5 c2c0b6"),
  P("b20", "Anthropic Light", "c96442 b5473a b8863e 9a6a2f 788c5d 5f7343 3f7d72 5fa093 3f6f9f 6a9bcc a04a6b c46686"),
  // The terminal's own ANSI colors (graphite's), in Black Sun's order where it has them (blue,
  // teal, green, yellow, then its bright yellow where Black Sun has orange, red, pink, violet,
  // indigo, cyan, olive, grey).
  P("b21", "Black Sun TUI", "96b2d7 8cbdc3 a6bd91 d8be87 ead2a1 dc8c95 f0a5ad b5a2ce b0cbef a4d5db bad5a2 818793"),
];
const builtin = () => BUILTIN.map((p) => ({ ...p, colors: [...p.colors] }));
const IDS = BUILTIN.map((p) => p.id);
// The built-in ones there were before `known` was kept.
const FIRST = IDS.slice(0, 15);

// The palette each theme comes with, by the theme's id (themes.js). Solarized's colors are made
// for both of its backgrounds, so its two themes share one.
export const THEME_PALETTE = {
  "black-sun": "b1", nord: "b2", "catppuccin-mocha": "b3", dracula: "b4", "gruvbox-dark": "b5",
  "solarized-dark": "b6", "solarized-light": "b6", "tokyo-night": "b7", "rose-pine": "b8",
  monokai: "b16", "gruvbox-light": "b17", "one-dark": "b18", "anthropic-dark": "b19", "anthropic-light": "b20", tui: "b21",
};
// A theme's palette id (null for a theme that isn't black-sun's).
export const forTheme = (themeId) => THEME_PALETTE[themeId] ?? null;
// The ids of the themes a palette comes with; none for one that is only a palette.
export const themesOf = (id) => Object.keys(THEME_PALETTE).filter((k) => THEME_PALETTE[k] === id);

// `more` put after the last built-in palette of `palettes` (before a person's own).
function withBuiltin(palettes, more) {
  let at = 0;
  palettes.forEach((p, i) => { if (IDS.includes(p.id)) at = i + 1; });
  return [...palettes.slice(0, at), ...more, ...palettes.slice(at)];
}

// Nothing saved (or nothing usable) is the built-in palettes with the first selected. A palette
// keeps its good colors, takes the first palette's for the rest, and has SIZE of them.
export function normalize(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const seen = new Set();
  const palettes = [];
  for (const p of Array.isArray(r.palettes) ? r.palettes : []) {
    if (!p || typeof p.id !== "string" || !p.id || seen.has(p.id)) continue;
    seen.add(p.id);
    const given = Array.isArray(p.colors) ? p.colors : [];
    palettes.push({
      id: p.id,
      name: typeof p.name === "string" ? p.name : "",
      colors: BUILTIN[0].colors.map((c, i) => (HEX.test(given[i]) ? given[i].toLowerCase() : c)),
    });
  }
  if (!palettes.length) return { current: BUILTIN[0].id, palettes: builtin(), known: IDS };
  // Built-in ones this state was never offered (added since it was saved) join the others.
  const known = Array.isArray(r.known) ? r.known : FIRST;
  const fresh = builtin().filter((p) => !known.includes(p.id) && !seen.has(p.id));
  return { current: seen.has(r.current) ? r.current : palettes[0].id, palettes: fresh.length ? withBuiltin(palettes, fresh) : palettes, known: IDS };
}

export const paletteName = (p) => p?.name.trim() || "Untitled palette";
// The selected palette.
export const current = (state) => state.palettes.find((p) => p.id === state.current) ?? state.palettes[0];

export function select(state, id) {
  return state.palettes.some((p) => p.id === id) ? { ...state, current: id } : state;
}

// A theme's palette selected; one a person removed is back first, as it came.
export function selectBuiltin(state, id) {
  if (state.palettes.some((p) => p.id === id)) return select(state, id);
  const back = builtin().filter((p) => p.id === id);
  return back.length ? { ...state, current: id, palettes: withBuiltin(state.palettes, back) } : state;
}

// A copy of a palette, right after it, selected. Returns { state, id }.
export function duplicate(state, id) {
  const at = state.palettes.findIndex((p) => p.id === id);
  if (at < 0) return { state, id: null };
  const n = state.palettes.reduce((m, p) => Math.max(m, Number(/^p(\d+)$/.exec(p.id)?.[1] ?? 0)), 0) + 1;
  const copy = { id: `p${n}`, name: `${paletteName(state.palettes[at])} copy`, colors: [...state.palettes[at].colors] };
  return { state: { ...state, current: copy.id, palettes: [...state.palettes.slice(0, at + 1), copy, ...state.palettes.slice(at + 1)] }, id: copy.id };
}

// The palette gone (never the last one). If it was the selected one, the one before it is.
export function remove(state, id) {
  const at = state.palettes.findIndex((p) => p.id === id);
  if (at < 0 || state.palettes.length < 2) return state;
  const palettes = state.palettes.filter((p) => p.id !== id);
  return { ...state, current: state.current === id ? palettes[Math.max(0, at - 1)].id : state.current, palettes };
}

export function rename(state, id, name) {
  return { ...state, palettes: state.palettes.map((p) => (p.id === id ? { ...p, name } : p)) };
}

// One color of a palette changed; anything that isn't a color is ignored.
export function setColor(state, id, slot, color) {
  if (!HEX.test(color) || !(slot >= 0 && slot < SIZE)) return state;
  return { ...state, palettes: state.palettes.map((p) => (p.id === id ? { ...p, colors: p.colors.map((c, i) => (i === slot ? color.toLowerCase() : c)) } : p)) };
}

// The built-in palettes as they came (ones removed are back, ones edited are reset), first; the
// ones a person made stay after them.
export function restore(state) {
  const own = state.palettes.filter((p) => !BUILTIN.some((b) => b.id === p.id));
  const palettes = [...builtin(), ...own];
  return { ...state, current: palettes.some((p) => p.id === state.current) ? state.current : palettes[0].id, palettes };
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// The place of the color closest to `color` among `colors` (0 when it isn't a color).
export function nearest(colors, color) {
  if (!HEX.test(color ?? "")) return 0;
  const a = rgb(color);
  const far = (c) => rgb(c).reduce((sum, v, i) => sum + (v - a[i]) ** 2, 0);
  return colors.reduce((best, c, i) => (far(c) < far(colors[best]) ? i : best), 0);
}

// A color as hue (0-360), saturation and brightness (0-100), and back: what the picker's sliders move.
export function toHsv(hex) {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: Math.round(h * 60) % 360, s: Math.round(max ? (d / max) * 100 : 0), v: Math.round(max * 100) };
}

export function fromHsv({ h, s, v }) {
  const S = s / 100, V = v / 100;
  const f = (n) => { const k = (n + h / 60) % 6; return V - V * S * Math.max(0, Math.min(k, 4 - k, 1)); };
  return "#" + [f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
}
