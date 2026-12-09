// node graph.test.mjs [pasta-de-um-repo-git]
import assert from "node:assert";
import { execFileSync } from "node:child_process";
import { parseLog, layout, toSvg, ROW } from "./graph.js";

const fake = [
  "m\x1fa b\x1fm\x1fMerge\x1f3\x1fHEAD -> main",
  "b\x1fc\x1fb\x1fFeature\x1f2\x1forigin/feat",
  "a\x1fc\x1fa\x1fMain work\x1f2\x1f",
  "c\x1f\x1fc\x1fRoot\x1f1\x1ftag: v1",
].join("\n");
const rows = layout(parseLog(fake));
assert.equal(rows.rows.length, 4);
assert.equal(rows.rows[0].forks.length, 1, "o merge abre uma lane para o 2º pai");
assert.equal(rows.rows[3].merges.length, 1, "as duas lanes se encontram na raiz");
const svg = toSvg(rows.rows, rows.lanes);
assert.ok(svg.startsWith("<svg") && svg.includes(`height="${4 * ROW}"`));

const repo = process.argv[2];
if (repo) {
  const log = execFileSync("git", ["log", "--all", "--date-order", "-n", "80", "--pretty=format:%H%x1f%P%x1f%h%x1f%s%x1f%ct%x1f%D"], { cwd: repo, encoding: "utf8" });
  const l = layout(parseLog(log));
  console.log(`${l.rows.length} commits, ${l.lanes} lanes, svg ${toSvg(l.rows, l.lanes).length} bytes`);
}
console.log("ok");
