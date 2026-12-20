// Grades /first-pass check reports in evals/out against expected.json.
//
//   node evals/grade.mjs evals/out [fixture...]
//
// A finding counts as caught when one line of the report quotes it and also
// uses one of its expected words, such as "cut" or "internal". A keep string
// counts as wrongly cut when a string-table row quotes it, in quotes, with the
// verdict Cut. Matching the quoted string keeps a screen-name column from counting.
// This is a rough first grade. Read the reports before recording results.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  "..",
);
const [outDir = path.join(root, "evals", "out"), ...only] =
  process.argv.slice(2);
const fixtures = only.length
  ? only
  : fs.readdirSync(path.join(root, "evals", "fixtures"));

const rows = [];
let caughtTotal = 0;
let expectedTotal = 0;
for (const name of fixtures) {
  const reportFile = path.join(outDir, `${name}.md`);
  const expected = JSON.parse(
    fs.readFileSync(
      path.join(root, "evals", "fixtures", name, "expected.json"),
      "utf8",
    ),
  );
  if (!fs.existsSync(reportFile)) {
    rows.push({ name, note: "no report" });
    continue;
  }
  const lines = fs.readFileSync(reportFile, "utf8").toLowerCase().split("\n");
  const caught = [];
  const missed = [];
  for (const f of expected.findings) {
    const hit = f.detect.some((d) =>
      lines.some(
        (line) =>
          line.includes(d.quote.toLowerCase()) &&
          d.any.some((w) => line.includes(w.toLowerCase())),
      ),
    );
    (hit ? caught : missed).push(f.id);
  }
  const wrongCuts = expected.keep
    .filter((k) =>
      lines.some(
        (line) =>
          [`"${k.string}"`, `“${k.string}”`, `\`${k.string}\``].some((q) =>
            line.includes(q.toLowerCase()),
          ) && /\|\s*\**cut\**\s*\|/.test(line),
      ),
    )
    .map((k) => k.string);
  caughtTotal += caught.length;
  expectedTotal += expected.findings.length;
  rows.push({
    name,
    caught,
    missed,
    wrongCuts,
    total: expected.findings.length,
  });
}

console.log("| Fixture | Caught | Missed | Keep strings cut |");
console.log("|---|---|---|---|");
for (const r of rows) {
  if (r.note) console.log(`| ${r.name} | ${r.note} | | |`);
  else
    console.log(
      `| ${r.name} | ${r.caught.length}/${r.total} | ${r.missed.join(", ") || "none"} | ${r.wrongCuts.join(", ") || "none"} |`,
    );
}
console.log(`\nTotal: ${caughtTotal}/${expectedTotal} seeded findings caught.`);
