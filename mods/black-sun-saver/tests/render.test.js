import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const source = fileURLToPath(new URL("../", import.meta.url));
const runtime = spawnSync("herdr-app", ["--version"], { encoding: "utf8", timeout: 15000 });

for (const kind of ["donut", "koi"]) {
  for (const [width, height, elapsed] of [[900, 1300, 3], [2203.5, 1376.5, 3], [3840, 2160, 8]]) {
    test(`${kind} prepares and renders a ${width}x${height} frame within Herdr's deadlines`, (t) => {
      if (runtime.error?.code === "ENOENT") return t.skip("herdr-app is not installed");
      assert.equal(runtime.status, 0, runtime.stderr);
      const directory = mkdtempSync(join(tmpdir(), "black-sun-render-"));
      try {
        for (const name of ["donut.js", "koi.js", "grid.js", "mod.json"]) {
          cpSync(join(source, name), join(directory, name));
        }
        cpSync(join(source, "main.js"), join(directory, "saver.js"));
        // A normal check never gets an on_size_change, so it only renders an empty root.
        writeFileSync(join(directory, "main.js"), `
import Saver from "./saver.js";
import { setShared } from "herdr";
export default class SizedSaver extends Saver {
  init(props, cx) {
    super.init(props, cx);
    this.size = { width: ${width}, height: ${height} };
    setShared("black-sun.settings", { saverKind: "${kind}" });
    this.prepareFrame(this.started + ${elapsed} * 1000);
  }
}
`);
        const result = spawnSync("herdr-app", ["check", directory], { encoding: "utf8", timeout: 30000 });
        assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}\n${result.error ?? ""}`);
      } finally {
        rmSync(directory, { recursive: true, force: true });
      }
    });
  }
}
