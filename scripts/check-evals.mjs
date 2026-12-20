// Checks the eval fixtures. CI can't run a model, so this checks the
// structure of every fixture and runs the deterministic part: taste-scan must
// catch every finding marked with a `scan` rule, and nothing on the control.
import fs from "node:fs";
import path from "node:path";
import {
  RULE_IDS,
  scanSource,
} from "../skills/first-pass/scripts/taste-scan.mjs";

const root = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  "..",
);
const fixturesDir = path.join(root, "evals", "fixtures");
const errors = [];
const fail = (msg) => errors.push(msg);
const norm = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();
const STRUCTURAL = new Set([
  "synonyms",
  "traffic-light",
  "tinted-pill",
  "heavy-panel",
]);

const fixtures = fs
  .readdirSync(fixturesDir)
  .filter((d) => fs.statSync(path.join(fixturesDir, d)).isDirectory());
if (fixtures.length === 0) fail("no fixtures in evals/fixtures");
if (!fs.existsSync(path.join(root, "evals", "RESULTS.md")))
  fail("evals/RESULTS.md is missing");

let scanned = 0;
for (const name of fixtures) {
  const dir = path.join(fixturesDir, name);
  for (const file of ["index.html", "brief.md", "expected.json"])
    if (!fs.existsSync(path.join(dir, file)))
      fail(`${name}: ${file} is missing`);
  if (errors.length) continue;

  let expected;
  try {
    expected = JSON.parse(
      fs.readFileSync(path.join(dir, "expected.json"), "utf8"),
    );
  } catch (error) {
    fail(`${name}/expected.json: ${error.message}`);
    continue;
  }
  const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  const text = norm(html.replace(/&amp;/g, "&"));
  if (expected.fixture !== name)
    fail(`${name}: expected.json names fixture "${expected.fixture}"`);
  if (typeof expected.screen !== "string")
    fail(`${name}: expected.json needs a "screen" description`);
  if (!Array.isArray(expected.findings))
    fail(`${name}: "findings" must be an array`);
  if (!Array.isArray(expected.keep)) fail(`${name}: "keep" must be an array`);
  if (!expected.control && expected.findings.length === 0)
    fail(`${name}: no findings and not marked as a control`);

  const ids = new Set();
  const found = scanSource(html, path.join(dir, "index.html"));
  scanned += 1;
  for (const f of expected.findings || []) {
    const where = `${name}/${f.id}`;
    if (!f.id || ids.has(f.id)) fail(`${where}: missing or duplicate id`);
    ids.add(f.id);
    if (!Number.isInteger(f.pattern) || f.pattern < 1 || f.pattern > 8)
      fail(`${where}: pattern must be 1 to 8`);
    if (!f.string || !f.why) fail(`${where}: needs "string" and "why"`);
    if (!Array.isArray(f.detect) || f.detect.length === 0)
      fail(`${where}: needs at least one "detect" entry`);
    for (const d of f.detect || [])
      if (!d.quote || !Array.isArray(d.any) || d.any.length === 0)
        fail(`${where}: each detect entry needs "quote" and "any"`);
    if (f.scan) {
      if (!RULE_IDS.includes(f.scan))
        fail(`${where}: unknown taste-scan rule "${f.scan}"`);
      const hit = found.some(
        (h) =>
          h.rule === f.scan &&
          (STRUCTURAL.has(h.rule) ||
            norm(h.text).includes(norm(f.string)) ||
            norm(f.string).includes(norm(h.text))),
      );
      if (!hit)
        fail(
          `${where}: taste-scan rule "${f.scan}" didn't catch "${f.string}"`,
        );
    }
  }
  for (const k of expected.keep || []) {
    if (!text.includes(norm(k.string)))
      fail(`${name}: keep string "${k.string}" isn't in index.html`);
    const flagged = found.find(
      (h) => h.severity === "flag" && norm(h.text) === norm(k.string),
    );
    if (flagged)
      fail(
        `${name}: taste-scan flags the keep string "${k.string}" (${flagged.rule})`,
      );
  }
  if (expected.control && found.length > 0)
    fail(
      `${name}: control fixture should scan clean, got ${found.map((h) => h.rule).join(", ")}`,
    );
}

if (errors.length) {
  console.error(errors.map((e) => `check-evals: ${e}`).join("\n"));
  process.exit(1);
}
console.log(
  `check-evals: ${scanned} fixtures are well formed and taste-scan catches every marked finding.`,
);
