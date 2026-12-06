// The shell script that asks Anthropic how much of the Claude limits is used, with Claude Code's
// own login. Where that login is kept depends on the system: the macOS keychain, and everywhere
// else (Windows, Linux) the file ~/.claude/.credentials.json. The token stays inside the shell
// command. Pure text, no `herdr` imports: main.js runs it, tests/login.test.js tries the token step.

// Leaves `found` ("yes" when a login was found at all) and `tok` (Claude's access token, or empty).
// Only sh, cat, tr, grep, head and sed: Git Bash on Windows has no python3, and no `security`.
export const TOKEN_SH = `
found=
cred=$(security find-generic-password -s "Claude Code-credentials" -w 2>/dev/null) || cred=
[ -n "$cred" ] || cred=$(cat "\${CLAUDE_CONFIG_DIR:-$HOME/.claude}/.credentials.json" 2>/dev/null)
[ -n "$cred" ] && found=yes
tok=$(printf '%s' "$cred" | tr -d '\\r\\n' | grep -o '"claudeAiOauth"[[:space:]]*:[[:space:]]*{[^}]*}' | grep -o '"accessToken"[[:space:]]*:[[:space:]]*"[^"]*"' | head -1 | sed 's/"$//; s/.*"//')
`;

export const CLAUDE_SH = `${TOKEN_SH}
[ -n "$found" ] || { echo '{"error":"no Claude Code login found (macOS keychain, or ~/.claude/.credentials.json)"}'; exit 0; }
[ -n "$tok" ] || { echo '{"error":"could not read the Claude Code login"}'; exit 0; }
curl -s --max-time 20 https://api.anthropic.com/api/oauth/usage -H "Authorization: Bearer $tok" -H "anthropic-beta: oauth-2025-04-20"
`;
