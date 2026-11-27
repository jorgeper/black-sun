// Run: node --test mods/spaces-tree/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, claudeWindow, contextColor } from "../context.js";
import { mix } from "../times.js";

test("Claude: input plus cache reads and writes, over its window", () => {
  const out = 'claude\tt7\t100\t"model":"claude-opus-5-5" "input_tokens":2 "cache_creation_input_tokens":702 "cache_read_input_tokens":319829 "input_tokens":2 \n';
  assert.equal(parse(out).claude.get("t7"), 32);
  const small = 'claude\tt8\t1\t"model":"claude-sonnet-4-5" "input_tokens":1000 "cache_read_input_tokens":49000\n';
  assert.equal(parse(small).claude.get("t8"), 25);
});

test("Claude: the newest session in a terminal wins; no reply yet, no percent", () => {
  const out = 'claude\tt7\t200\t"input_tokens":100000 "model":"claude-haiku-4"\nclaude\tt7\t100\t"input_tokens":10\nclaude\tt9\t1\t\n';
  const { claude } = parse(out);
  assert.equal(claude.get("t7"), 50);
  assert.equal(claude.has("t9"), false);
});

test("claudeWindow: 1M for Claude 5 models or past 200k, else 200k", () => {
  assert.equal(claudeWindow("claude-opus-5-5", 10), 1000000);
  assert.equal(claudeWindow("claude-sonnet-4-5", 10), 200000);
  assert.equal(claudeWindow("claude-sonnet-4-5", 250000), 1000000);
  assert.equal(claudeWindow(null, 10), 200000);
});

test("Codex: the newest rollout for a folder, last turn's tokens past its baseline", () => {
  const out = [
    'codex\t/a\t"last_token_usage":{"input_tokens":115655,"cached_input_tokens":115072,"output_tokens":120,"total_tokens":115775} "model_context_window":475000',
    'codex\t/a\t"last_token_usage":{"total_tokens":5} "model_context_window":475000',
    'codex\t/b\t',
  ].join("\n");
  const { codex } = parse(out);
  assert.equal(codex.get("/a"), 22);
  assert.equal(codex.has("/b"), false);
});

test("contextColor: green when low, red when full, blended between", () => {
  const g = "#00ff00", a = "#ffaa00", r = "#ff0000";
  assert.equal(contextColor(10, g, a, r, mix), g);
  assert.equal(contextColor(60, g, a, r, mix), a);
  assert.equal(contextColor(95, g, a, r, mix), r);
  assert.equal(contextColor(45, g, a, r, mix), mix(g, a, 0.5));
});
