// How full each agent's context is, shown as a percent on its row (green, toward red as it fills).
// One script per machine (this computer, or another through exec's `on`) prints, for each live
// Claude Code session, its terminal (HC_TERMINAL_ID) and the token counts of its last reply; and
// for the 40 newest Codex rollouts, the folder and the last token_count. Nothing is sent anywhere.
// Pure but for the script's text; main.js runs it.

// Lines: "claude\t<terminal>\t<startedAt>\t<fields>" and "codex\t<cwd>\t<fields>", newest Codex
// rollout first. Fields are the JSON key/value pairs grep found, space-separated.
export const SCRIPT = String.raw`
for f in "$HOME"/.claude/sessions/*.json; do
  [ -f "$f" ] || continue
  j=$(cat "$f")
  pid=$(printf %s "$j" | grep -o '"pid":[0-9]*' | head -1 | cut -d: -f2)
  sid=$(printf %s "$j" | grep -o '"sessionId":"[^"]*"' | head -1 | cut -d'"' -f4)
  cwd=$(printf %s "$j" | grep -o '"cwd":"[^"]*"' | head -1 | cut -d'"' -f4)
  at=$(printf %s "$j" | grep -o '"startedAt":[0-9]*' | head -1 | cut -d: -f2)
  [ -n "$pid" ] && [ -n "$sid" ] && [ -n "$cwd" ] || continue
  term=""
  if [ -r "/proc/$pid/environ" ]; then term=$(tr '\0' '\n' < "/proc/$pid/environ" | grep '^HC_TERMINAL_ID=' | head -1 | cut -d= -f2)
  else term=$(ps eww -o command= -p "$pid" 2>/dev/null | grep -o 'HC_TERMINAL_ID=[^ ]*' | head -1 | cut -d= -f2); fi
  [ -n "$term" ] || continue
  log="$HOME/.claude/projects/$(printf %s "$cwd" | sed 's/[/.]/-/g')/$sid.jsonl"
  [ -f "$log" ] || continue
  line=$(tail -c 2000000 "$log" | grep '"usage"' | grep -v '"isSidechain":true' | tail -1)
  printf 'claude\t%s\t%s\t%s\n' "$term" "$at" "$(printf %s "$line" | grep -o -e '"model":"[^"]*"' -e '"input_tokens":[0-9]*' -e '"cache_creation_input_tokens":[0-9]*' -e '"cache_read_input_tokens":[0-9]*' | tr '\n' ' ')"
done
for f in $(ls -t "$HOME"/.codex/sessions/*/*/*/rollout-*.jsonl 2>/dev/null | head -40); do
  cwd=$(head -c 20000 "$f" | grep -o '"cwd":"[^"]*"' | head -1 | cut -d'"' -f4)
  line=$(tail -c 1000000 "$f" | grep '"token_count"' | tail -1)
  printf 'codex\t%s\t%s\n' "$cwd" "$(printf %s "$line" | grep -o -e '"last_token_usage":{[^}]*}' -e '"model_context_window":[0-9]*' | tr '\n' ' ')"
done
`;

const num = (fields, key) => {
  const m = new RegExp(`"${key}":(\\d+)`).exec(fields);
  return m ? Number(m[1]) : null;
};

// Claude Code's log has no window size: Claude 5 models (and any session already past 200k)
// have 1M, others 200k.
export function claudeWindow(model, used) {
  if (used > 200000 || /^claude-[a-z]+-5/.test(model ?? "")) return 1000000;
  return 200000;
}

// Codex counts about 12k tokens of its own (instructions, tools) out of every window, as its
// own status line does.
const CODEX_BASE = 12000;

// The script's output: { claude: Map terminal -> pct, codex: Map cwd -> pct } (pct 0-100, whole).
export function parse(out) {
  const claude = new Map(), started = new Map(), codex = new Map();
  for (const line of (out ?? "").split("\n")) {
    const [kind, key, ...rest] = line.split("\t");
    if (kind === "claude" && key) {
      const [at, fields = ""] = rest;
      const input = num(fields, "input_tokens");
      if (input === null) continue;
      if (started.has(key) && started.get(key) > Number(at || 0)) continue;
      const used = input + (num(fields, "cache_creation_input_tokens") ?? 0) + (num(fields, "cache_read_input_tokens") ?? 0);
      const model = /"model":"([^"]*)"/.exec(fields)?.[1] ?? null;
      started.set(key, Number(at || 0));
      claude.set(key, pct(used, claudeWindow(model, used)));
    } else if (kind === "codex" && key && !codex.has(key)) {
      const fields = rest[0] ?? "";
      const total = num(fields, "total_tokens"), window = num(fields, "model_context_window");
      if (total === null || !window) continue;
      codex.set(key, window > CODEX_BASE ? pct(Math.max(0, total - CODEX_BASE), window - CODEX_BASE) : pct(total, window));
    }
  }
  return { claude, codex };
}

const pct = (used, window) => Math.max(0, Math.min(100, Math.round((used / window) * 100)));

// The color for a percent: green, through amber at 60%, to red from 85%.
export function contextColor(p, green, amber, red, mix) {
  if (p <= 30) return green;
  if (p < 60) return mix(green, amber, (p - 30) / 30);
  if (p < 85) return mix(amber, red, (p - 60) / 25);
  return red;
}
