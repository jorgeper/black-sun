// black-sun's themes: the colors of the terminals and panels. Herdr reads a theme from
// `themes/<name>.json` in its home, and a layout is shared as its mods only, so the themes live
// here and the one picked is written there (as `black-sun-<id>.json`) before Herdr is told to
// show it. "Black Sun" is Herdr's own graphite, the look black-sun was made in: no file.
// Herdr keeps a light and a dark pick and shows the one for the person's appearance
// (settings.json `appearance`, else the system's), so picking a theme of the other lightness
// sets `appearance` too.

// Two colors mixed: `by` of the way from a to b.
export function mix(a, b, by) {
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const x = rgb(a), y = rgb(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * by).toString(16).padStart(2, "0")).join("");
}

// The panels' colors, from the terminal's background and the text color for panels: Herdr's own
// are neutral grays whatever the theme, so each is given in the theme's tint. Sidebars and bars
// sit a step back from the terminals, menus and buttons a step forward; hover, selected and
// borders stay Herdr's (see-through, so they take the tint under them).
export function panels(bg, ink, dark, accent) {
  const back = dark ? "#000000" : ink;
  const dim = mix(ink, bg, 0.55);
  return {
    accent, accent_foreground: bg,
    background: bg, surface: bg,
    canvas: mix(bg, back, dark ? 0.16 : 0.07),
    chrome: mix(bg, back, dark ? 0.3 : 0.04),
    popover: dark ? mix(bg, ink, 0.07) : mix(bg, "#ffffff", 0.6),
    raised: mix(bg, ink, dark ? 0.12 : 0.07),
    foreground: ink, muted: mix(ink, bg, 0.3), dim, idle: dim, unknown: dim,
    solid: ink, solid_foreground: bg,
  };
}

// ansi: black red green yellow blue magenta cyan white, then the bright eight.
// ink: the panels' text color, when the terminal's is too faint for a sidebar.
// status: a theme's own status colors ({ working, blocked, done }), else Herdr's.
const theme = (id, name, dark, background, foreground, selection, accent, ansi, ink = foreground, status = {}) =>
  ({ id, name, dark, file: { background, foreground, selection, cursor: foreground, ansi, colors: { ...panels(background, ink, dark, accent), ...status } } });

// Herdr's graphite terminal colors, as its themes() reports them.
const GRAPHITE = ["#45484f", "#dc8c95", "#a6bd91", "#d8be87", "#96b2d7", "#b5a2ce", "#8cbdc3", "#d2d4d9",
  "#818793", "#f0a5ad", "#bad5a2", "#ead2a1", "#b0cbef", "#cbb7e6", "#a4d5db", "#f0f0f2"];

export const BLACK_SUN = { id: "black-sun", name: "Black Sun", dark: true, builtin: "graphite",
  // What graphite looks like, for its strip in the list.
  strip: ["#131416", "#e6e6e6", "#8b7cf6", "#f87171", "#86c98a", "#e5c07b", "#7aa2f7", "#c678dd", "#56b6c2"] };

export const THEMES = [
  BLACK_SUN,
  // Black Sun with everything in the terminal's own colors, as a TUI is: graphite's terminal as
  // is, the panels' text the terminal's, the accent its blue, and working, needs you and done its
  // yellow, red and blue. (The UI font is the layout's: black-sun sets the terminals' one.)
  theme("tui", "Black Sun TUI", true, "#17191d", "#d2d4d9", "#394454", GRAPHITE[4], GRAPHITE, "#d2d4d9",
    { working: GRAPHITE[3], blocked: GRAPHITE[1], done: GRAPHITE[4] }),
  theme("monokai", "Monokai", true, "#272822", "#f8f8f2", "#49483e", "#a6e22e",
    ["#49483e", "#f92672", "#a6e22e", "#e6db74", "#66d9ef", "#ae81ff", "#a1efe4", "#f8f8f2",
     "#75715e", "#f92672", "#a6e22e", "#e6db74", "#66d9ef", "#ae81ff", "#a1efe4", "#f9f8f5"]),
  theme("dracula", "Dracula", true, "#282a36", "#f8f8f2", "#44475a", "#bd93f9",
    ["#44475a", "#ff5555", "#50fa7b", "#f1fa8c", "#bd93f9", "#ff79c6", "#8be9fd", "#f8f8f2",
     "#6272a4", "#ff6e6e", "#69ff94", "#ffffa5", "#d6acff", "#ff92df", "#a4ffff", "#ffffff"]),
  theme("gruvbox-dark", "Gruvbox Dark", true, "#282828", "#ebdbb2", "#504945", "#fe8019",
    ["#3c3836", "#cc241d", "#98971a", "#d79921", "#458588", "#b16286", "#689d6a", "#a89984",
     "#928374", "#fb4934", "#b8bb26", "#fabd2f", "#83a598", "#d3869b", "#8ec07c", "#ebdbb2"]),
  theme("gruvbox-light", "Gruvbox Light", false, "#fbf1c7", "#3c3836", "#d5c4a1", "#af3a03",
    ["#3c3836", "#cc241d", "#98971a", "#d79921", "#458588", "#b16286", "#689d6a", "#7c6f64",
     "#928374", "#9d0006", "#79740e", "#b57614", "#076678", "#8f3f71", "#427b58", "#282828"]),
  theme("solarized-dark", "Solarized Dark", true, "#002b36", "#839496", "#073642", "#268bd2",
    ["#073642", "#dc322f", "#859900", "#b58900", "#268bd2", "#d33682", "#2aa198", "#eee8d5",
     "#586e75", "#cb4b16", "#859900", "#b58900", "#268bd2", "#6c71c4", "#2aa198", "#fdf6e3"], "#c5cccb"),
  theme("solarized-light", "Solarized Light", false, "#fdf6e3", "#657b83", "#eee8d5", "#268bd2",
    ["#073642", "#dc322f", "#859900", "#b58900", "#268bd2", "#d33682", "#2aa198", "#93a1a1",
     "#586e75", "#cb4b16", "#859900", "#b58900", "#268bd2", "#6c71c4", "#2aa198", "#002b36"], "#3b4f58"),
  theme("nord", "Nord", true, "#2e3440", "#d8dee9", "#434c5e", "#88c0d0",
    ["#3b4252", "#bf616a", "#a3be8c", "#ebcb8b", "#81a1c1", "#b48ead", "#88c0d0", "#e5e9f0",
     "#4c566a", "#bf616a", "#a3be8c", "#ebcb8b", "#81a1c1", "#b48ead", "#8fbcbb", "#eceff4"]),
  theme("tokyo-night", "Tokyo Night", true, "#1a1b26", "#c0caf5", "#283457", "#7aa2f7",
    ["#414868", "#f7768e", "#9ece6a", "#e0af68", "#7aa2f7", "#bb9af7", "#7dcfff", "#a9b1d6",
     "#565f89", "#f7768e", "#9ece6a", "#e0af68", "#7aa2f7", "#bb9af7", "#7dcfff", "#c0caf5"]),
  theme("catppuccin-mocha", "Catppuccin Mocha", true, "#1e1e2e", "#cdd6f4", "#45475a", "#cba6f7",
    ["#45475a", "#f38ba8", "#a6e3a1", "#f9e2af", "#89b4fa", "#f5c2e7", "#94e2d5", "#bac2de",
     "#585b70", "#f38ba8", "#a6e3a1", "#f9e2af", "#89b4fa", "#f5c2e7", "#94e2d5", "#a6adc8"]),
  theme("one-dark", "One Dark", true, "#282c34", "#abb2bf", "#3e4451", "#61afef",
    ["#3f4451", "#e06c75", "#98c379", "#e5c07b", "#61afef", "#c678dd", "#56b6c2", "#abb2bf",
     "#5c6370", "#e06c75", "#98c379", "#e5c07b", "#61afef", "#c678dd", "#56b6c2", "#ffffff"]),
  theme("rose-pine", "Rosé Pine", true, "#191724", "#e0def4", "#403d52", "#c4a7e7",
    ["#26233a", "#eb6f92", "#31748f", "#f6c177", "#9ccfd8", "#c4a7e7", "#ebbcba", "#e0def4",
     "#6e6a86", "#eb6f92", "#31748f", "#f6c177", "#9ccfd8", "#c4a7e7", "#ebbcba", "#e0def4"]),
  // Warm near-black and ivory with a clay orange, after Anthropic's and Claude's look.
  theme("anthropic-dark", "Anthropic Dark", true, "#262624", "#f0eee6", "#3d3d3a", "#d97757",
    ["#3d3d3a", "#d1675a", "#8fa86e", "#d4a27f", "#6a9bcc", "#c46686", "#8fb8ae", "#c2c0b6",
     "#87867f", "#d97757", "#a3bd82", "#e3c39f", "#8ab4dd", "#d98aa5", "#bcd1ca", "#faf9f5"]),
  theme("anthropic-light", "Anthropic Light", false, "#faf9f5", "#141413", "#e8e6dc", "#c96442",
    ["#141413", "#b5473a", "#5f7343", "#9a6a2f", "#3f6f9f", "#a04a6b", "#3f7d72", "#87867f",
     "#5e5d59", "#c96442", "#788c5d", "#b8863e", "#6a9bcc", "#c46686", "#5fa093", "#3d3d3a"]),
];

// The name Herdr knows a theme by: its file in themes/, without ".json".
export const herdrName = (t) => t.builtin ?? `black-sun-${t.id}`;

// A theme's file as text, or null for one Herdr has itself.
export const fileText = (t) => (t.file ? JSON.stringify(t.file, null, 2) + "\n" : null);

// Nine colors that show a theme at a glance: background, text, accent, then red to cyan.
export const strip = (t) => t.strip ?? [t.file.background, t.file.foreground, t.file.colors.accent, ...t.file.ansi.slice(1, 7)];

// The theme on screen, by the name Herdr shows (settings().theme); null when it isn't one of these.
export function showing(name) {
  return THEMES.find((t) => herdrName(t) === name)?.id ?? null;
}

// settings.json with `appearance` set for a theme of that lightness; null when it already
// shows that lightness (`dark`: what shows now) or the text isn't a JSON object.
export function withAppearance(text, wantDark, dark) {
  if (wantDark === dark) return null;
  let json;
  try { json = text ? JSON.parse(text) : {}; } catch { return null; }
  if (!json || typeof json !== "object" || Array.isArray(json)) return null;
  // Set already: only that word changes, so the rest of the file stays as the person wrote it.
  const set = /("appearance"\s*:\s*)"(?:light|dark)"/;
  if (set.test(text ?? "")) return text.replace(set, `$1"${wantDark ? "dark" : "light"}"`);
  return JSON.stringify({ ...json, appearance: wantDark ? "dark" : "light" }, null, 2) + "\n";
}
