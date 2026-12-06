// Run: node --test mods/weekly-usage/tests/*.test.js
// Runs the token step under sh with a made-up home and a stand-in `security`, so neither the real
// keychain nor the real login file is read.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, delimiter } from "node:path";
import { TOKEN_SH, CLAUDE_SH } from "../login.js";

// `keychain`: what the stand-in `security` prints (null: it fails, as with no entry).
// `file`: the text of <home>/.claude/.credentials.json (null: no file).
function token({ keychain = null, file = null, env = {}, dir = ".claude" } = {}) {
  const root = mkdtempSync(join(tmpdir(), "weekly-usage-"));
  try {
    const bin = join(root, "bin"), home = join(root, "home");
    mkdirSync(bin);
    mkdirSync(join(home, dir), { recursive: true });
    writeFileSync(join(bin, "security"), keychain === null ? "#!/bin/sh\nexit 44\n" : `#!/bin/sh\ncat <<'EOF'\n${keychain}\nEOF\n`, { mode: 0o755 });
    if (file !== null) writeFileSync(join(home, dir, ".credentials.json"), file);
    return execFileSync("sh", ["-c", `${TOKEN_SH}\nprintf '%s|%s' "$found" "$tok"`], {
      encoding: "utf8",
      env: { ...process.env, CLAUDE_CONFIG_DIR: "", ...env, HOME: home.replaceAll("\\", "/"), PATH: `${bin}${delimiter}${process.env.PATH}` },
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const login = (tok, more = "") => `{${more}"claudeAiOauth":{"accessToken":"${tok}","refreshToken":"r","expiresAt":1,"scopes":["a","b"]}}`;

test("no keychain entry (Windows, Linux): the login file is read", () => {
  assert.equal(token({ file: login("from-file") }), "yes|from-file");
});

test("a keychain entry wins over the file (macOS)", () => {
  assert.equal(token({ keychain: login("from-keychain"), file: login("from-file") }), "yes|from-keychain");
});

test("Claude's own token is taken, not an MCP server's that comes first", () => {
  const mcp = '"mcpOAuth":{"x":{"serverName":"x","accessToken":"mcp-token"}},';
  assert.equal(token({ file: login("claude-token", mcp) }), "yes|claude-token");
});

test("a login file written over several lines, with CRLF", () => {
  const file = JSON.stringify(JSON.parse(login("pretty")), null, 2).replaceAll("\n", "\r\n");
  assert.equal(token({ file }), "yes|pretty");
});

test("neither: nothing found, no token", () => {
  assert.equal(token(), "|");
});

test("a login with no Claude token in it: found, but no token", () => {
  assert.equal(token({ file: '{"mcpOAuth":{"x":{"accessToken":"mcp-token"}}}' }), "yes|");
});

test("CLAUDE_CONFIG_DIR says where the file is", () => {
  const root = mkdtempSync(join(tmpdir(), "weekly-usage-cfg-"));
  try {
    writeFileSync(join(root, ".credentials.json"), login("elsewhere"));
    assert.equal(token({ env: { CLAUDE_CONFIG_DIR: root.replaceAll("\\", "/") } }), "yes|elsewhere");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the whole script names no program only one system has", () => {
  assert.doesNotMatch(CLAUDE_SH, /python|\/usr\/bin\//);
});
