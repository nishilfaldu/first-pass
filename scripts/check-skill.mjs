// Checks the skill itself: frontmatter, links, anchors, file references,
// the verbatim prompts, the taste.md structure, and that nothing private
// slipped into the repo.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  "..",
);
const skillDir = path.join(root, "skills", "first-pass");
const errors = [];
const fail = (msg) => errors.push(msg);

// The prompts ship word for word. Change a hash only when the author changes the prompt.
const PROMPT_HASHES = {
  "ambition.md": "da6877843582080f",
  "detail-view.md": "342c2f93ed9a4cc9",
  "discovery.md": "7e2edfdca09fc556",
  "first-principles.md": "b63ba9a57f928fa6",
  "when-to-stop.md": "6a58e2b5c5045c71",
};

function read(file) {
  return fs.readFileSync(file, "utf8");
}

// --- Frontmatter -------------------------------------------------------------

function frontmatter(text, file) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) {
    fail(`${file}: no YAML frontmatter`);
    return {};
  }
  const data = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (!kv) {
      fail(`${file}: can't parse frontmatter line: ${line}`);
      continue;
    }
    let value = kv[2].trim();
    if (/^".*"$/.test(value)) value = JSON.parse(value);
    data[kv[1]] = value;
  }
  return data;
}

const skillFile = path.join(skillDir, "SKILL.md");
const meta = frontmatter(read(skillFile), "SKILL.md");
if (meta.name !== "first-pass")
  fail(`SKILL.md: name must be "first-pass", got "${meta.name}"`);
if (!/^[a-z0-9-]{1,64}$/.test(meta.name || ""))
  fail(
    "SKILL.md: name must be lowercase letters, digits and hyphens, 64 at most",
  );
if (!meta.description) fail("SKILL.md: description is missing");
else {
  if (meta.description.length > 1024)
    fail(
      `SKILL.md: description is ${meta.description.length} characters, over 1024`,
    );
  if (/[<>]/.test(meta.description))
    fail("SKILL.md: description must not contain angle brackets");
}

// --- Links, anchors and file references -------------------------------------

function slug(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s/g, "-");
}

function anchors(file) {
  const text = read(file).replace(/```[\s\S]*?```/g, "");
  return new Set(
    [...text.matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) => slug(m[1])),
  );
}

function markdownFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", "out"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...markdownFiles(full));
    else if (entry.name.endsWith(".md")) out.push(full);
  }
  return out;
}

for (const file of markdownFiles(root)) {
  const rel = path.relative(root, file);
  const text = read(file).replace(/```[\s\S]*?```/g, "");
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1];
    if (/^(https?:|mailto:)/.test(target)) continue;
    const [p, hash] = target.split("#");
    const dest = p ? path.resolve(path.dirname(file), p) : file;
    if (!fs.existsSync(dest)) {
      fail(`${rel}: link to missing file ${target}`);
      continue;
    }
    if (hash && dest.endsWith(".md") && !anchors(dest).has(hash))
      fail(`${rel}: link to missing heading ${target}`);
  }
}

// Paths named in code font inside the skill, such as `reference/check.md`.
for (const file of markdownFiles(skillDir)) {
  const rel = path.relative(root, file);
  for (const m of read(file).matchAll(
    /`((?:reference|prompts|scripts)\/[\w./-]+)`/g,
  )) {
    if (!fs.existsSync(path.join(skillDir, m[1])))
      fail(`${rel}: names missing file ${m[1]}`);
  }
}

// --- Prompts ----------------------------------------------------------------

for (const [name, want] of Object.entries(PROMPT_HASHES)) {
  const file = path.join(skillDir, "prompts", name);
  if (!fs.existsSync(file)) {
    fail(`prompts/${name} is missing`);
    continue;
  }
  const text = read(file);
  const body = text.slice(text.indexOf("## Template"));
  const got = createHash("sha256").update(body).digest("hex").slice(0, 16);
  if (got !== want)
    fail(
      `prompts/${name}: the template or example changed. These prompts ship word for word.`,
    );
}

// --- taste.md structure ------------------------------------------------------

const taste = read(path.join(skillDir, "taste.md"));
const sections = taste.split(/^## (?=\d+\. )/m).slice(1);
if (sections.length < 8)
  fail(
    `taste.md: expected at least 8 numbered patterns, found ${sections.length}`,
  );
for (const section of sections) {
  const title = section.split("\n")[0];
  for (const part of [
    "**Rule:**",
    "**Why:**",
    "**Before → after:**",
    "**Check:**",
  ])
    if (!section.includes(part))
      fail(`taste.md: pattern "${title}" has no ${part}`);
}

// --- Privacy ----------------------------------------------------------------

const tracked = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard"],
  { cwd: root, encoding: "utf8" },
)
  .split("\n")
  .filter(
    (f) =>
      f && !f.endsWith("pnpm-lock.yaml") && fs.existsSync(path.join(root, f)),
  );
const ALLOWED_EMAILS = /^(noreply@anthropic\.com|[\w.+-]+@example\.(com|org))$/;
for (const f of tracked) {
  const text = read(path.join(root, f));
  for (const m of text.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g))
    if (
      !ALLOWED_EMAILS.test(m[0]) &&
      !/^[\w.+-]+@\d/.test(m[0]) &&
      !m[0].includes("@commitlint") &&
      !m[0].includes("@biomejs")
    )
      fail(`${f}: contains an email address (${m[0]})`);
  if (
    /\/Users\/[\w.-]+|\/home\/[\w.-]+\//.test(text) &&
    f !== "scripts/check-skill.mjs"
  )
    fail(`${f}: contains a local home path`);
}

if (errors.length) {
  console.error(errors.map((e) => `check-skill: ${e}`).join("\n"));
  process.exit(1);
}
console.log(
  "check-skill: SKILL.md, links, prompts, taste.md and privacy checks pass.",
);
