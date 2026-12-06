// Run: node --test mods/spaces-tree/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, claudeWindow, contextColor, modelName, modelLabel, modelSlot } from "../context.js";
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

test("Claude and Codex: the model and effort of the last reply", () => {
  const out = [
    'claude\tt7\t100\t"model":"claude-opus-5-5" "input_tokens":2 "effort":"medium" "effort":"medium" ',
    'claude\tt8\t100\t"model":"claude-sonnet-4-5-20250929" "input_tokens":2 ',
    'claude\tt9\t100\t"model":"<synthetic>" "input_tokens":0 ',
    'codex\t/a\t"last_token_usage":{"total_tokens":20000} "model_context_window":475000  "model":"gpt-5.4" "effort":"high" ',
    'codex\t/b\t"last_token_usage":{"total_tokens":20000} "model_context_window":475000  ',
  ].join("\n");
  const { claudeModel, codexModel } = parse(out);
  assert.equal(claudeModel.get("t7"), "Opus 5.5 medium");
  assert.equal(claudeModel.get("t8"), "Sonnet 4.5");
  assert.equal(claudeModel.has("t9"), false);
  assert.equal(codexModel.get("/a"), "gpt-5.4 high");
  assert.equal(codexModel.has("/b"), false);
});

test("modelName: Claude ids as people say them, others as they are", () => {
  assert.equal(modelName("claude-fable-5-2"), "Fable 5.2");
  assert.equal(modelName("claude-opus-4-20250514"), "Opus 4");
  assert.equal(modelName("claude-opus-4-1-20250805"), "Opus 4.1");
  assert.equal(modelName("claude-3-5-sonnet-20241022"), "Sonnet 3.5");
  assert.equal(modelName("claude-opus-5-5[1m]"), "Opus 5.5");
  assert.equal(modelName("gpt-5.4"), "gpt-5.4");
  assert.equal(modelName(null), null);
  assert.equal(modelLabel("claude-haiku-5-5", null), "Haiku 5.5");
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

test("model pill: each family has its own place in the palette, whatever the version or effort", () => {
  const slots = ["Fable 5.2 medium", "Opus 5.5 high", "Sonnet 5.5", "Haiku 5.5 low", "gpt-5.2-codex high"].map((l) => modelSlot(l, 12));
  assert.equal(new Set(slots).size, 5);
  assert.equal(modelSlot("Opus 5.5 high", 12), modelSlot("Opus 4.1", 12));
  assert.equal(modelSlot("gpt-5.2-codex", 12), modelSlot("gpt-6 high", 12));
});

test("model pill: an unknown family always lands on the same color, inside the palette", () => {
  const s = modelSlot("mystery-1 medium", 12);
  assert.equal(s, modelSlot("mystery-1 low", 12));
  assert.ok(Number.isInteger(s) && s >= 0 && s < 12);
  assert.ok(modelSlot("Fable 5.2", 4) < 4);
});
