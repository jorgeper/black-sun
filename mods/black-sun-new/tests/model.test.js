// Run: node --test mods/black-sun-new/tests/*.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { choices, byKey, moved, command, height, recents, remember, pretty, places, picked, tempName, spaceName, machineRows, startAt, typedPath, RESOLVE, NEW, CHROME, ROW, RECENT } from "../model.js";

const agents = [
  { key: "claude", name: "Claude Code", icon: "icons/claude.svg", tint: false, run: ["claude"], installed: true },
  { key: "gemini", name: "Gemini", run: ["gemini"], installed: false },
  { key: "codex", name: "Codex", icon: "icons/codex.svg", tint: true, run: ["codex", "--yolo"], installed: true },
];

test("choices: the terminal first, then only installed agents, in order", () => {
  assert.deepEqual(choices(agents).map((c) => c.key), ["terminal", "claude", "codex"]);
  assert.deepEqual(choices(undefined).map((c) => c.key), ["terminal"]);
  assert.deepEqual(choices([{ key: "x", installed: true }]).map((c) => c.key), ["terminal"]);
});

test("byKey: numbers pick by place, anything else picks nothing", () => {
  const list = choices(agents);
  assert.equal(byKey("1", list).key, "terminal");
  assert.equal(byKey("3", list).key, "codex");
  assert.equal(byKey("4", list), null);
  assert.equal(byKey("0", list), null);
  assert.equal(byKey("a", list), null);
});

test("moved: arrows go around at the ends", () => {
  assert.equal(moved(0, -1, 3), 2);
  assert.equal(moved(2, 1, 3), 0);
  assert.equal(moved(1, 1, 3), 2);
  assert.equal(moved(0, 1, 0), 0);
});

test("command: a tab in the given space, or a new space that starts with the choice", () => {
  const [terminal, claude, codex] = choices(agents);
  assert.deepEqual(command(terminal, "sp1"), ["tab.new", { space: "sp1" }]);
  assert.deepEqual(command(codex, "sp1"), ["tab.new", { name: NEW, space: "sp1", argv: ["codex", "--yolo"] }]);
  assert.deepEqual(command(terminal, null), ["space.new", {}]);
  assert.deepEqual(command(claude, null), ["space.new", { tab: NEW, argv: ["claude"] }]);
  assert.equal(command(null, "sp1"), null);
});

test("height: room for the folder step's rows at least and nine at most", () => {
  assert.equal(height(1), CHROME + (RECENT + 1) * ROW);
  assert.equal(height(8), CHROME + 8 * ROW);
  assert.equal(height(20), CHROME + 9 * ROW);
});

test("command: with a folder, it starts there", () => {
  const [terminal, claude] = choices(agents);
  assert.deepEqual(command(terminal, "sp1", "/Users/me/src/a"), ["tab.new", { space: "sp1", folder: "/Users/me/src/a" }]);
  assert.deepEqual(command(claude, "sp1", "/Users/me/src/a"), ["tab.new", { name: NEW, space: "sp1", argv: ["claude"], folder: "/Users/me/src/a" }]);
  assert.deepEqual(command(terminal, null, "/Users/me/src/a"), ["space.new", { folder: "/Users/me/src/a" }]);
  assert.deepEqual(command(claude, null, "/Users/me/src/a"), ["space.new", { tab: NEW, argv: ["claude"], folder: "/Users/me/src/a" }]);
});

test("recents: picked before first, then where terminals are, each once, five at most", () => {
  assert.deepEqual(recents(["/Users/me/b", "/Users/me/a/"], ["/Users/me/a", "/Users/me/c", null, "relative", "/Users/me/b"]), ["/Users/me/b", "/Users/me/a", "/Users/me/c"]);
  assert.deepEqual(recents(null, ["/1", "/2", "/3", "/4", "/5", "/6"]), ["/1", "/2", "/3", "/4", "/5"]);
  assert.deepEqual(recents(undefined, undefined), []);
  assert.deepEqual(recents(["/"], []), ["/"]);
});

test("remember: the picked folder goes first, once, and the list stays short", () => {
  assert.deepEqual(remember(["/a", "/b"], "/b/"), ["/b", "/a"]);
  assert.deepEqual(remember(null, "/a"), ["/a"]);
  assert.deepEqual(remember(["/a"], null), ["/a"]);
  assert.equal(remember(Array.from({ length: 30 }, (_x, i) => `/f${i}`), "/new").length, 20);
});

test("pretty: the folder's name, and where it is with home as ~", () => {
  assert.deepEqual(pretty("/Users/me/src/project"), { name: "project", parent: "~/src" });
  assert.deepEqual(pretty("/Users/me"), { name: "~", parent: "" });
  assert.deepEqual(pretty("/home/me/x"), { name: "x", parent: "~" });
  assert.deepEqual(pretty("/opt"), { name: "opt", parent: "/" });
  assert.deepEqual(pretty("/"), { name: "/", parent: "" });
});

test("places and picked: the folders then the row for Finder; what the picker printed", () => {
  assert.deepEqual(places(["/a", "/b"], true).map((p) => p.key), ["/a", "/b", "choose"]);
  assert.deepEqual(places(["/a"], false).map((p) => p.key), ["/a"]);
  assert.equal(picked("/Users/me/src/x/\n"), "/Users/me/src/x");
  assert.equal(picked(""), null);
  assert.equal(picked(undefined), null);
});

test("tempName: the first temp-<n> no open space has", () => {
  assert.equal(tempName([]), "temp-1");
  assert.equal(tempName(["project", "temp-1", "Temp-2 ", "temp-4"]), "temp-3");
  assert.equal(tempName(["temp-2"]), "temp-1");
  assert.equal(tempName(undefined), "temp-1");
});

test("spaceName and command: the typed name, or the offered one; a new space is given it", () => {
  assert.equal(spaceName("  My thing ", "temp-1"), "my-thing");
  assert.equal(spaceName("   ", "temp-1"), "temp-1");
  assert.equal(spaceName(undefined, "temp-2"), "temp-2");
  const [terminal, claude] = choices(agents);
  assert.deepEqual(command(terminal, null, "/a", "temp-1"), ["space.new", { name: "temp-1", folder: "/a" }]);
  assert.deepEqual(command(claude, null, null, "x"), ["space.new", { name: "x", tab: NEW, argv: ["claude"] }]);
  // A tab added to a space isn't named here.
  assert.deepEqual(command(terminal, "sp1", "/a", "x"), ["tab.new", { space: "sp1", folder: "/a" }]);
  // An agent added to a space: its tab is given the name.
  assert.deepEqual(command(claude, "sp1", "/a", "temp-2"), ["tab.new", { name: "temp-2", space: "sp1", argv: ["claude"], folder: "/a" }]);
});

test("command: a new space on another machine names it; a tab never does", () => {
  const [terminal, claude] = choices(agents);
  assert.deepEqual(command(terminal, null, null, null, "vps"), ["space.new", { machine: "vps" }]);
  assert.deepEqual(command(claude, null, "/home/me/src/a", "x", "vps"), ["space.new", { name: "x", tab: NEW, argv: ["claude"], folder: "/home/me/src/a", machine: "vps" }]);
  assert.deepEqual(command(claude, null, "/a", null, null), ["space.new", { tab: NEW, argv: ["claude"], folder: "/a" }]);
  assert.deepEqual(command(claude, null, "/a", null, ""), ["space.new", { tab: NEW, argv: ["claude"], folder: "/a" }]);
  assert.deepEqual(command(terminal, "vps/sp1", "/a", null, "vps"), ["tab.new", { space: "vps/sp1", folder: "/a" }]);
});

test("machineRows: this computer first, then each machine whose layout is ready, once", () => {
  const rows = machineRows([{ name: "vps", layout: "ready" }, { name: null, layout: "ready" }, { name: "off", layout: "unavailable" }, { name: "slow", layout: "loading" }, { name: "vps", layout: "ready" }, { name: "b", layout: "ready" }]);
  assert.deepEqual(rows, [{ key: "", name: "This computer", machine: null }, { key: "vps", name: "vps", machine: "vps" }, { key: "b", name: "b", machine: "b" }]);
  assert.deepEqual(machineRows([{ name: null, layout: "ready" }]).map((r) => r.key), [""]);
  assert.deepEqual(machineRows(undefined).map((r) => r.key), [""]);
  assert.deepEqual(machineRows([null, {}, { name: 3, layout: "ready" }]).map((r) => r.key), [""]);
});

test("startAt: the machine used last, else this computer", () => {
  const rows = machineRows([{ name: "vps", layout: "ready" }, { name: "b", layout: "ready" }]);
  assert.equal(startAt(rows, "b"), 2);
  assert.equal(startAt(rows, ""), 0);
  assert.equal(startAt(rows, "gone"), 0);
  assert.equal(startAt(rows, undefined), 0);
});

test("places: on another machine, the folders then the row for typing a path", () => {
  assert.deepEqual(places(["/a"], false, true).map((p) => p.key), ["/a", "type"]);
  assert.deepEqual(places([], false, true), [{ key: "type", type: true }]);
  assert.deepEqual(places(["/a"], true, false).map((p) => p.key), ["/a", "choose"]);
});

test("typedPath: trimmed, and nothing typed is the home folder", () => {
  assert.equal(typedPath("  ~/src/a  "), "~/src/a");
  assert.equal(typedPath(""), "~");
  assert.equal(typedPath("   "), "~");
  assert.equal(typedPath(undefined), "~");
  assert.equal(typedPath("/srv/x"), "/srv/x");
});

test("RESOLVE: prints the folder a typed path names, with ~ as home; fails when there is none", () => {
  const home = realpathSync(mkdtempSync(join(tmpdir(), "bs-new-")));
  mkdirSync(join(home, "src", "my repo"), { recursive: true });
  const ask = (p) => execFileSync("sh", ["-c", RESOLVE, "sh", p], { cwd: home, env: { ...process.env, HOME: home }, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  assert.equal(picked(ask("~")), home);
  assert.equal(picked(ask("~/src/my repo/")), join(home, "src", "my repo"));
  assert.equal(picked(ask(join(home, "src"))), join(home, "src"));
  assert.equal(picked(ask("src")), join(home, "src"));
  assert.throws(() => ask("~/nope"));
  assert.throws(() => ask("~other-user-that-is-not-there/x"));
  assert.throws(() => ask("-x"));
});
