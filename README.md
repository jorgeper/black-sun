<h1 align="center">
  <img src="assets/black-sun.png" alt="" width="72" align="absmiddle"> black sun
</h1>

<p align="center">
  A <a href="https://herdr.dev">Herdr</a> layout for running many coding agents at once<br>
  and always knowing which one needs you.
</p>

## What it does

black-sun turns Herdr into a control room for Claude Code and Codex agents. Every space (a project, a branch, a worktree) is a box in the sidebar with its agents and terminals inside, each named after what it is doing. A character at the right of each row tells you at a glance who is working, who is done and who is waiting for you, and ⌘1–9 jump to any of them from anywhere.

A grid view puts terminals from different spaces next to each other, in any arrangement of rows and columns, so you can watch several agents at once. A row in the sidebar shows exactly which skills and MCP servers each agent has loaded and where they come from, and how much of your weekly Claude and Codex limits is used.

This is how I like to run my agents, so it is built around my own workflow. It has some features I think are cool, and I will keep changing it as it suits me.

It is a layout plus fourteen small mods. Installing it leaves your own layouts and mods as they are, and `Ctrl+Shift+L` switches back.

## What it looks like

![The sidebar with four spaces, their agents and status marks, and the tab bar](assets/screens/sidebar-and-tabs.png)

*Spaces as boxes with their agents and terminals, each space's name in its tag's color. The focused agent is tinted in the highlight color; what each agent is doing shows at the right of its row.*

| | |
|---|---|
| ![Grid view: four terminals from three spaces](assets/screens/grid-view.png) | ![Arranging the grid by dragging a tile](assets/screens/arrange.png) |
| *Grid view: terminals from three spaces, one of them a full-height column.* | *Arrange: drag a tile; the see-through tile shows where it lands.* |
| ![The settings window with color palettes and a color picker](assets/screens/settings-colors.png) | ![A space's right-click menu](assets/screens/space-menu.png) |
| *Settings: palettes, the highlight color, gradients and the status glow.* | *A space's menu, with the row of colors that tags it.* |

## Install

Ask any coding agent:

```
Read ~/.config/herdr-app/AGENTS.md, then add this layout: herdr.dev/layouts/jorgeper/black-sun
```

It reads every file first, adds the layout and its mods next to yours (yours stay as they are), and switches to it. `Ctrl+Shift+L` switches back. It needs macOS and Claude Code.

For the hotkeys, open black-sun's settings (the gear in the Spaces header) and click **Add missing keys**, or add them yourself ([see below](#hotkeys-in-keysjson)).

Do this on each computer, including after updating an existing install: hotkeys are local and installing the layout does not configure them. Without black-sun's bindings, ⌘N still runs Herdr's own **New space**, rather than **Add to space**, and ⌘S may do nothing.

## What black-sun gives you

### Spaces, agents and terminals

- **Each space is a box** in the sidebar with its agents and plain terminals inside. Double-click a space to fold it; the chevron in the header folds all of them down to just the spaces. A space with more than one agent or terminal shows how many after its name.
- **Spaces | Agents.** The top of the sidebar switches between the spaces and Herdr's Agents list (sorted by priority or grouped by space).
- **Each row** shows its number, its icon and name, and at its right end what the agent is doing, or how long it has been resting. Resting agents fade with age: the name and time are brightest for a minute, then dim over a day.
- **Numbers you can jump to.** Rows count 1, 2, 3… down the whole sidebar, so ⌘3 is the same agent wherever you are. A setting counts them per space instead.
- **A "new" dialog.** ⌘N (or a space's **Add to space**) adds a terminal or an agent to the space you're in; ⌘S (or **+** in the Spaces header) starts a new space with one. When herdr-core has other machines connected, a new space first asks which machine it goes on (this computer or one of them; it starts on the one you used last), and the **+** on a machine's row in the sidebar opens the dialog for that machine. Pick what to start by its number, then the folder: the five used most recently on that machine, or **Choose another folder…** for Finder's folder picker. On another machine that last row is **Type another path…**: type a folder (`~` is that machine's home) and it is checked there before going on. A new space, or an agent added to a space, is named as you type, or `temp-1`, `temp-2`… when you just press Enter (a plain terminal added to a space starts at once).
- **The full name on hover.** A long name is cut short in its row; hover it for all of it.
- **Drag an agent or terminal to reorder or move it.** Dropped on another row of its space it lands above or below that row (a line shows where). Dropped on another space's box it moves there, still running, as a new tab of that space (between spaces of the same machine).
- **Sort a space.** The sort button on a space's header sorts its rows once: by most recent activity, by type (Claude, Codex, terminals…), or by type and then recent. You can still drag them afterwards.
- **Context used.** A Claude Code or Codex agent's row shows how full its context is, as a percentage that goes from green through amber to red.
- **Model and effort.** After a Claude Code or Codex agent's name, a small pill with the model and effort its last reply used, such as `Opus 5.5 medium`. Each model family has its own color from the selected palette (Fable, Opus, Sonnet, Haiku and Codex each differ), and the pill is smaller than the name on every theme, Black Sun TUI included. On a narrow sidebar it is cut short before the name is.
- **Flag agents.** Right-click an agent and choose **Flag agent** to give its sidebar row a flag and a bold name. Flag as many as you like. Flags survive restarts. Choose **Unflag agent** to clear one.
- **Archive.** Right-click a row and choose **Archive** to hide it in its space; it keeps running. A space's right-click menu has **Show archived (N)** / **Hide archived**; archived rows show dimmed, and **Unarchive** brings one back.
- **Spaces that stay.** Closing a space's last terminal or agent leaves the space, empty, and asks whether to close it too (Enter closes it, Esc keeps it).
- **Drag a space to reorder.** The space goes faint, a small card follows the pointer, and a slot with its name shows where it will land: above or below the space you're over.
- **Worktrees** sit under their checkout, and spaces on other machines are grouped under the machine.

### Status and focus at a glance

- **Status is one character** at the right of a row and on its tab: braille dots going around while an agent works (yellow), the same dots in red when it needs you, a check mark that glints now and then when it's done. A resting agent shows how long it has been resting.
- **The focused one stands out.** The agent or terminal with the keyboard is tinted in a highlight color you choose. Its pane and its space's box have their border in that color. Choose **None** for no colored borders (the focused one then gets the theme's plain tint).
- **Selected boxes all look the same.** The shown tab, the focused row, the Spaces | Agents switch and the **Grid**, **Files** and **Changes** buttons while on: the same height, padding and highlight tint.
- **Glows and gradients, if you like them.** Settings can show status as a glow coming in from the right edge (yellow working, blue done, red needs you, gray idle; working ones pulse), and fade the focused row from its space's tag color into the highlight. All are off until you turn them on.
- **The same everywhere.** Sidebar rows, the tab bar's tabs and grid view's tabs are all drawn the same way.

### Grid view

- **Terminals from any spaces next to each other**, in place of the shown space's tabs: the **Grid** button at the right end of the tab bar (tinted in the highlight while it's on). Agents and plain terminals alike.
- **Picking something outside the grid leaves it.** Clicking an agent that isn't in the grid (or ⌘1–9 to one) closes grid view and shows it, so the keyboard never goes to a terminal you can't see.
- **Titles as tabs or on each card.** By default the bar above the grid has a tab per terminal (click to focus, ✕ on the focused one takes it out, right-click for its menu) and each card is just the terminal, outlined in the highlight color when it has the keyboard. A setting gives each card its own title bar instead.
- **Add** a terminal from an agent's or a space's right-click menu, or by dragging an agent from the sidebar. Taking one out leaves it running.
- **Arrange** shows the grid as small tiles to drag into rows and columns, nested as deep as you like: one terminal can take a full-height column while others stack beside it. A see-through tile shows where the terminal would land and how big it would be. A tile's edge puts it beside that tile; closer to the edge, beside the bigger group that ends there; its middle swaps the two. Drag the gaps to resize.

### Agent names

- An agent's sidebar row and its tab show the same name, in kebab-case (`fix-login-bug`): up to 5 words on the row, 2–3 on the tab. They come from the agent's own title; one too long for the tab is shortened by Claude Haiku.
- A just-started agent reads `<new>` until it says what it's doing.
- **Rename** (⌘R or F2; ⇧F2 for the space) opens a small dialog that keeps the name in kebab-case as you type; double-clicking a tab does the same. **Auto-name** (⌘⇧R) names an agent after what its session is doing now. **Auto-name all** (⌘⇧A) does every agent at once. **Name after issue**, in an agent's right-click menu, is kept per agent: its name becomes the number and title of the GitHub issue its worktree is working on (`180-deep-security-review`), read from a branch named `work/<number>-<words>` as the Claude Code status line does; **Stop naming after issue** gives it its own title back. Automatic names never replace one you typed.

### Skills, MCP servers and usage

A row near the bottom of the sidebar holds three things side by side: **Skills N**, **MCP N** and usage as four percentages. On the narrow rail they stack: ◆, ⬡ and four thin bars, one under the other.

- **Skills N** opens a dialog with the skills a Claude agent has loaded, grouped by where they come from: this project, yours, your claude.ai account, each plugin, and built in. The project's `.agents/skills` (which Codex reads) is a group of its own. A dropdown switches agents. A Codex or other agent shows the `.agents/skills` folders it can read; **Global** shows everything installed, without duplicates. A skill's or plugin's **ⓘ** shows its kind, source, location on disk, description, and how to update or remove it.
- **MCP N** does the same for MCP servers: which connected and which failed (a red dot, all the way up the tree), the tools each one gave the agent, and its instructions. A server's **ⓘ** shows its status or error and how to fix it, and its config with every secret value hidden.
- **Usage** for Claude, Fable and Codex (weekly limits) and Copilot (premium requests this month): the percentages in the row, colored green, amber or red. Its chevron opens bars underneath with when each limit resets, in a full view (one row each) or a compact one (one line), with a refresh button.

### Menus and hotkeys

- **Right-click an agent:** Rename, Flag or Unflag agent, Auto-name, Auto-name all, Name after issue (or Stop naming after issue), Open in Finder, Add to (or Remove from) grid view, and Close (the whole tab when the agent is alone in it, otherwise just its pane).
- **Right-click a space:** New space, Add to space (both open the "new" dialog), Rename, worktrees, add all of its terminals to grid view, a row of the palette's colors that tags the space (its name takes the color; the hollow square clears it), and Remove.

| Hotkey | Does |
|---|---|
| ⌘1–9 | Go to the agent or terminal with that number, in any space (or, with numbers per space, in the space you're in) |
| ⌘N | Add a terminal or agent to the space you're in |
| ⌘S | New space |
| ⌘⇧C / ⌘⇧X | New Claude Code / Codex agent in the space you're in |
| ⌘R or F2 / ⇧F2 | Rename the agent's tab / the space |
| ⌘⇧R | Auto-name the focused agent |
| ⌘⇧A | Auto-name every agent |
| ⌘⇧F | Open the focused agent's folder in Finder |

These keys need lines in your `keys.json`. Settings adds all of them except the rename keys, which you add by hand ([see below](#hotkeys-in-keysjson)). Without them ⌘1–9 stay Herdr's own: the tabs of the space you're in.

### Colors and tags

- **Themes.** Fifteen themes for the terminals and panels: Black Sun (Herdr's graphite, the look black-sun was made in), Black Sun TUI (graphite's terminal colors on every panel, and all text at the terminal's font size, like a TUI), Monokai, Dracula, Gruvbox Dark and Light, Solarized Dark and Light, Nord, Tokyo Night, Catppuccin Mocha, One Dark, Rosé Pine, and Anthropic Dark and Light. Sidebars, bars and menus take each theme's tint. Each theme comes with a palette, and choosing a theme offers to switch to it too.
- **Palettes.** Pick a palette of 12 colors from 21 built-in ones (Black Sun, Black Sun TUI, Nord, Catppuccin, Dracula, Gruvbox, Solarized, Tokyo Night, Rosé Pine and more), or duplicate one and make it yours: rename it, and change any color with a picker (hue, saturation, brightness, or a hex code).
- **One palette colors everything.** Tag colors and the highlight come from the selected palette, so picking another palette recolors them all.
- **Space tags.** Make your own tags in Settings, each a name and a color (say "ephemeral" and "permanent"), and choose one that new spaces start with. Or just pick a color in a space's right-click menu: that makes a tag in that color (name it in Settings if you like). A tagged space's name is in its tag's color; it can also show the tag as a small colored square (with **Tag squares** on), as the whole row in that color, or (with gradients on spaces) as its color coming in from the left of its row.

### Settings

The gear in the Spaces header opens a window you can drag, with − and + to make it smaller or bigger. It opens centered, as big as you left it but never taller than 84% of the Herdr window.

- **Theme:** a dropdown of the themes, each with a strip of its colors. Choosing a light theme switches Herdr to its light appearance, and a dark one back.
- **Sidebar:** show or hide the Skills, MCP and usage row, or each of the three; list plain terminals or only agents; keep spaces when their last terminal is closed; number rows down the whole sidebar or per space; grid view titles as tabs or on each card.
- **Colors** and **Space tags:** as above, plus the switches for gradients on spaces, gradients on agents and terminals, the status glow, the pulse, and tag squares (all off by default).
- **Yolo mode:** start every new Claude Code and Codex agent without permission prompts (Codex also without its sandbox).
- **Agent names:** name agents after their titles or not, how many words go on a sidebar row (3–8) and on a tab (2–4), and whether Haiku shortens long tab names or words are simply cut.
- **Usage:** how often Claude and Fable usage refreshes (1, 5, 15 or 30 minutes).
- **Screensaver:** on or off, how long with nothing typed, clicked or moved before it starts (1 to 30 minutes, 5 by default), a choice of Donut or Koi, and a preview. The selected character animation takes over the work area; a click on it or any key brings your terminals back. Koi use smaller characters for more detail, with a zoom-aware grid that stays bounded on large displays.
- **Hotkeys:** which black-sun hotkeys are set, with a button that adds the missing ones to `keys.json`.
- A link to Herdr's own Settings → Look for fonts and sizes.

The rest is Herdr's own: panes as cards (with square corners here), Files and Changes panels, status bar. Search is ⌘P.

## Mods

| Mod | What it does |
|---|---|
| `skill-tree` | "Skills N" in the sidebar's tools row. Click it for a dialog: pick any running agent from a dropdown (or Global). A Claude agent shows its skills grouped into This project, This project · .agents/skills, Yours, claude.ai account, each Plugin, and Built into Claude Code; a Codex or other agent shows its project's and your personal `.agents/skills`. A skill's **ⓘ** shows what kind it is, where it came from (plugin and marketplace, `npx skills`, git repo), where it is on disk, its own description, and how to update or remove it. Each plugin has an **ⓘ** too. |
| `mcp-tree` | "MCP N" in the tools row (with a red dot when a server failed). Click it for the same kind of dialog: pick a Claude agent (or Global) and see its MCP servers grouped into This project (`.mcp.json`), This project just you, Yours, claude.ai connectors, and each Plugin, each with a status dot and its tool count. A server's **ⓘ** shows its status or error and how to fix it, the tools it gave the agent, the instructions it gives Claude, its config without any secret values, and how to update or remove it. |
| `black-sun-brand` | The bar at the top of the sidebar: the layout's name as a path at a shell prompt, `~/black-sun`, with a pink block cursor after it, and Herdr's sidebar button. Also the sidebar's footer (Settings, Add machine). |
| `black-sun-saver` | The screensaver: choose the brand-colored donut or a koi pond drawn in shaded characters under Settings → Screensaver → Scene. Four red, white and black koi of different sizes wander along curved paths, each slowly rising and sinking, darker when deeper and in the shadow of those above, with bubbles and ripples on the surface and a shell prompt blinking in the corner. A click or key returns to the terminals. The ◐ button beside the settings gear in the Spaces header starts the selected scene immediately. |
| `black-sun-tabs` | The tab bar: Herdr's, with each tab drawn as in grid view (status character, optional tag square, fade and glow). A double-click renames a tab. |
| `black-sun-empty` | What a space with no terminal shows: a line saying so and **Add terminal or agent**. It is also the hidden placeholder tab that keeps such a space open. |
| `black-sun-new` | The "new" dialog: on which machine (when there is more than this computer), what to start (a terminal or an installed agent, by its number), in which folder, and a new space's name. On another machine it runs `sh` there to check a typed folder. |
| `black-sun-rename` | The rename dialog for an agent's tab or a space, keeping the name in kebab-case as you type. |
| `side-by-side` | Grid view: the Grid and Arrange buttons at the end of the tab bar, the bar above the grid with a tab per terminal, each card's title bar when titles are on each card, and the arrange view. |
| `spaces-tree` | Herdr's spaces list with each space in a box, its agents and plain terminals inside. The focused one is tinted in the highlight color. Each agent row shows the ⌘-number of its tab and, at its right end, its status character or how long it has been resting. Each agent gets two names from the same title, in kebab-case: up to 5 words on its sidebar row, 2–3 on its tab (the Agents list shows the tab's). A just-started agent shows `<new>` in both until it says what it's doing. Right-click an agent for **Rename** (⌘R, F2), **Auto-name** (⌘⇧R), which names both after what its session is doing now, or **Auto-name all** (⌘⇧A) for every agent at once. A name you type shows in both. **Open in Finder** (⌘⇧F) shows the folder the agent is in. |
| `agents-list` | Herdr's Agents list, behind the sidebar's Spaces \| Agents switch. In layouts without the switch, a chevron in its header folds it down to the header. |
| `sidebar-menu` | The sidebar's right-click menus, drawn like Herdr's own. An agent's: Rename, Flag or Unflag agent, Auto-name, Auto-name all, Name after issue, Open in Finder, grid view, Archive, Close. A space's: New space, Add to space, Rename, worktrees, grid view, Show or Hide archived, its tag (by color), Remove. Also the menu behind a space's sort button. |
| `black-sun-settings` | The settings window behind the Spaces header's gear. Themes, color palettes and space tags are chosen and made here. |
| `weekly-usage` | Limits used: Claude, Fable and Codex for the week, Copilot's premium requests for the month. Percentages in the tools row, and bars with time to reset underneath when opened. |

## What it reads and runs

- `weekly-usage` reads your Claude Code login (the macOS keychain, or `~/.claude/.credentials.json` on Windows and Linux) to call Anthropic's usage endpoint (the token never leaves the shell command), and reads your newest Codex session log. For Copilot it runs `gh api copilot_internal/user` with the GitHub CLI's own login (the endpoint Copilot reads its quota from; GitHub does not document it) and keeps only the premium-request quota and its reset date. Without `gh`, or signed out, the Copilot bar says so in its tooltip.
- `skill-tree` reads Claude Code's session files and skill folders under `~/.claude`, shared skills under `~/.agents/skills` and each agent's `<folder>/.agents/skills`, and runs `ps` to match each session to its Herdr terminal. It never writes anything and never runs the update or remove commands it shows; Reveal just runs `open -R`.
- `spaces-tree`'s **Auto-name** reads the end of that agent's session log (Claude Code's under `~/.claude/projects`, or the newest Codex log for that folder under `~/.codex/sessions`), takes up to 4,000 characters of what was said (no tool output), and asks Claude Haiku for a title with `claude -p`, using your own Claude Code login, for Codex agents too. It runs only when you ask, and changes nothing but the tab's name. To keep tab names short, a title longer than a tab allows (3 words by default) is also shortened by Haiku when it first appears; only the title is sent (no conversation). Settings can turn that off, or turn off naming after titles altogether.
- `spaces-tree`'s context percentages come from a small `sh` script run every 20 seconds on each machine that has agents: it reads Claude Code's session files under `~/.claude/sessions` (never the `.key` files) and the last usage line of each session's log, the newest Codex logs under `~/.codex/sessions`, and runs `ps` to match a session to its Herdr terminal. Only terminal ids, folders, model names, reasoning effort and token counts come back; nothing is written or sent anywhere.
- `black-sun-brand` runs `ioreg -c IOHIDSystem` every 5 seconds while the screensaver is on in settings, to read how long the Mac has been idle. `black-sun-saver` reads nothing outside Herdr.
- `spaces-tree`'s **Open in Finder** runs `open <folder>` on the agent's current folder, only when you ask.
- `black-sun-new` asks Herdr which agents are installed, and runs `osascript` to show Finder's folder picker only when you click **Choose another folder…**. The folders you pick are kept in Herdr's shared state, so they're offered first next time.
- `side-by-side` reads nothing outside Herdr. When the grid has a split inside a split, it runs `herdr-app do layout.set` (Herdr's own command line) to show it, because Herdr takes only so much nesting in a layout handed over by a mod directly.
- `agents-list`, `sidebar-menu`, `black-sun-tabs`, `black-sun-empty` and `black-sun-rename` read nothing outside Herdr. `black-sun-settings` and `spaces-tree` read Herdr's own `window.json` (the window's height) to size the settings window. `black-sun-settings` keeps its settings, the color palettes and the space tags in Herdr's shared state, and writes `keys.json` only when you click **Add missing keys** (it adds black-sun's section and changes nothing else). Its yolo switch writes Herdr's `programs.json` when you flip it: it adds `--dangerously-skip-permissions` to how Claude Code starts and `--dangerously-bypass-approvals-and-sandbox` to Codex's (and takes them out again), so it applies to every menu and layout in Herdr, and leaves the rest of the file as it is. Choosing a theme writes that theme's file into Herdr's `themes/` folder (`black-sun-<name>.json`, so Herdr's own theme list has it too), and when the theme is light and Herdr is showing dark (or the other way round) sets `appearance` in Herdr's `settings.json`, which every layout follows.
- `mcp-tree` reads the same session files plus MCP configs: `~/.claude.json` (through a small Python filter that passes on only server names, URLs without credentials or query, program names, and header and environment variable *names*, never their values), the project's `.mcp.json`, and enabled plugins' `.mcp.json`. It never shows a secret, never writes anything and never runs the commands it shows.

## Hotkeys in keys.json

Add this to `~/.config/herdr-app/keys.json` (installing the layout doesn't touch your keys). Settings → **Add missing keys** adds all but the three rename lines:

```json
"layout:black-sun": {
  "cmd-n": "spaces-tree.add",
  "cmd-s": "spaces-tree.create",
  "cmd-r": "spaces-tree.rename",
  "f2": "spaces-tree.rename",
  "shift-f2": "spaces-tree.rename-space",
  "cmd-shift-r": "spaces-tree.auto-name",
  "cmd-shift-a": "spaces-tree.auto-name-all",
  "cmd-shift-c": "spaces-tree.new-claude",
  "cmd-shift-x": "spaces-tree.new-codex",
  "cmd-shift-f": "spaces-tree.open-finder",
  "cmd-1": "spaces-tree.go-1",
  "cmd-2": "spaces-tree.go-2",
  "cmd-3": "spaces-tree.go-3",
  "cmd-4": "spaces-tree.go-4",
  "cmd-5": "spaces-tree.go-5",
  "cmd-6": "spaces-tree.go-6",
  "cmd-7": "spaces-tree.go-7",
  "cmd-8": "spaces-tree.go-8",
  "cmd-9": "spaces-tree.go-9"
}
```

Details for agents (and for rebuilding it) are in [RECIPE.md](RECIPE.md).

## Updating

Replace `layouts/black-sun.json` and the fourteen folders under `mods/` with the latest from this repo.

Keep your own `settings.json` and `keys.json`. Open black-sun's settings → **Add missing keys** on each computer to configure any missing layout shortcuts; it preserves custom bindings and reports conflicts. Check that ⌘N opens **Add to space** and ⌘S opens **New space**.

## License

MIT ([LICENSE](LICENSE)). `spaces-tree`, `agents-list`, `black-sun-brand`, `black-sun-tabs` and the layout are modified copies of Herdr's `spaces`, `agents`, `workspace-chrome` and `tabs` mods and `main` layout, used under the Apache License 2.0 ([LICENSE-herdr](LICENSE-herdr)).
