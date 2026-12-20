#!/usr/bin/env node
// Deterministic checks for the taste patterns in taste.md.
//
//   node taste-scan.mjs <file-or-folder>... [--json]
//
// Reads HTML, JSX, TSX, Vue, Svelte and Astro files, pulls out the visible
// strings and the styles, and flags candidates for patterns 1-6. Every hit is
// a candidate: confirm it on the rendered screen before reporting it.
// Exit codes: 0 no findings, 2 findings, 1 a target couldn't be read.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE_EXT = new Set([
  ".html",
  ".htm",
  ".jsx",
  ".tsx",
  ".vue",
  ".svelte",
  ".astro",
]);
const STYLE_EXT = new Set([".css"]);
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".impeccable",
  ".first-pass",
]);
const TEXT_ATTRS = ["placeholder", "aria-label", "title", "alt", "label"];

// --- String rules ------------------------------------------------------------

const STOPWORDS = new Set(
  "a an and are as at be by for from has have in into is it its of on or our that the their this to was we with you your all any can do does here how not now see view".split(
    " ",
  ),
);

const PAGINATION =
  /\b(step|page|question|part|slide|photo|image|picture|item|card|day|week|round|lesson|chapter)\s+\d[\d,]*\s+of\s+\d/i;

const STRING_RULES = [
  {
    id: "timing",
    pattern: 3,
    severity: "flag",
    test: /\b\d+(?:\.\d+)?\s?(?:ms|milliseconds)\b|\bin \d+(?:\.\d+)?\s?(?:s|sec|secs|seconds)\b/i,
    question: "Timings narrate internals. Remove.",
  },
  {
    id: "provenance",
    pattern: 3,
    severity: "flag",
    test: /\b(?:synthetic|demo (?:data|submissions?|content|records?|only)|sample data|mock(?:ed)? data|fake data|dummy (?:data|content)|placeholder data|for demonstration(?: purposes)?(?: only)?|generated (?:data|content)|not real data|test data)\b/i,
    question:
      "On-screen notice about where the data comes from. Remove (taste.md override).",
  },
  {
    id: "internals",
    pattern: 3,
    severity: "review",
    test: /\b(?:semantic(?:ally)?|embeddings?|vector (?:search|index|store)|LLMs?|GPT-?\d*|AI model|language model|machine learning|algorithm(?:ic|s)?|heuristics?|homography|hybrid (?:engine|search|ranking|relevance|model)|(?:ranking|search|matching|relevance|recommendation|scoring|inference|calibration|scheduling|pricing) engine|\b(?:our|the|an?)\s+(?:[\w-]+\s+){0,2}engine|engine v?\d[\d.]*|localStorage|sessionStorage|IndexedDB|this browser|API|endpoints?|webhooks?|JSON|regex|UUID|database|cosine|BM25|re-?rank(?:ed|er|ing)?)\b/i,
    question: "Names how the system works. Does the person need this to act?",
  },
  {
    id: "id-code",
    pattern: 3,
    severity: "review",
    test: /\b(?=[A-Z0-9-]*\d)[A-Z]{2,6}-[A-Z0-9]{3,}(?:-[A-Z0-9]{2,})*\b|\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/,
    question: "An ID or reference code. Can the person use it for anything?",
  },
  {
    id: "debug-dump",
    pattern: 3,
    severity: "flag",
    test: (text) => {
      for (const m of text.matchAll(/\(([^()]{6,})\)/g)) {
        const inner = m[1];
        const parts = inner.split(/[,;·|]/);
        if (parts.length >= 3 && /\d/.test(inner) && /[$€£%≤≥<>+–]/.test(inner))
          return true;
      }
      return false;
    },
    question:
      "Reads like a debug dump of the query or filters. Say it in words, or remove.",
  },
  {
    id: "count-of",
    pattern: 3,
    severity: "review",
    test: (text) =>
      /\b\d[\d,.]*\s+of\s+\d[\d,.]*\b/.test(text) && !PAGINATION.test(text),
    question:
      "An 'X of Y' count. Does the screen show X things, and does Y suggest hidden ones?",
  },
  {
    id: "narration",
    pattern: 1,
    severity: "flag",
    test: (text) =>
      /^(?:watching|listening|waiting|thinking|analy[sz]ing|processing|crunching|working on|looking for|searching for|fetching|syncing|checking(?: for)?|updating|refreshing)\b.*(?:…|\.\.\.)\s*$/i.test(
        text,
      ) ||
      (wordCount(text) <= 14 &&
        /^(?:tip:\s*)?(?:click|tap|hover(?: over)?|drag|press|scroll|double-click)\b/i.test(
          text,
        )),
    question:
      "Status commentary or an instruction for something the UI already shows. Cut?",
  },
  {
    id: "score-label",
    pattern: 1,
    severity: "review",
    test: /\b\d{1,3}%?\s*(?:match|fit)\b|\b(?:match|fit|quality) score\b|\btop pick\b|\bbest match\b/i,
    question: "A score or badge. Does anyone decide anything with it?",
  },
  {
    id: "char-hint",
    pattern: 2,
    severity: "review",
    test: /\b\d+\s*[–-]\s*\d+\s*(?:characters|chars)\b|\b(?:max(?:imum)?|up to|at most|no more than)\s+\d+\s*(?:characters|chars)\b/i,
    question:
      "A length hint. Does validation already say this? Does the brief need the limit at all?",
  },
  {
    id: "slogan",
    pattern: 4,
    severity: "review",
    test: /\b(?:curated|seamless(?:ly)?|effortless(?:ly)?|elevate[sd]?|unlock(?:s|ed)?|supercharge[sd]?|reimagined|next-gen(?:eration)?|cutting-edge|magic(?:al|ally)?|delightful|empower(?:s|ing)?|revolutioni[sz]e[sd]?|game-?changing|world-class|journey|studio|crafted|bespoke|powered by|directed by|by feeling)\b/i,
    question: "Slogan or AI-voice wording. Say plainly what it is.",
  },
  {
    id: "decorative-glyph",
    pattern: 4,
    severity: "review",
    test: /[✦✧✨⭐★☆🚀🎉💡🔥]/u,
    question: "A decorative glyph. Does it carry meaning?",
  },
];

const SYNONYM_GROUPS = [
  ["form", "survey", "questionnaire", "intake"],
  ["project", "workspace", "board"],
  ["customer", "client"],
  ["version", "revision", "initial"],
  ["show", "podcast", "series"],
  ["submission", "response", "entry"],
  ["delete", "remove", "discard", "trash"],
  ["booking", "appointment", "reservation"],
  ["listing", "property"],
  ["member", "user", "teammate"],
];

export const RULE_IDS = [
  ...STRING_RULES.map((r) => r.id),
  "eyebrow",
  "heading-repeat",
  "label-repeat",
  "repeated-string",
  "synonyms",
  "tinted-pill",
  "heavy-panel",
  "traffic-light",
];

// --- Extraction --------------------------------------------------------------

function lineAt(source, index) {
  let line = 1;
  for (let i = 0; i < index && i < source.length; i++)
    if (source[i] === "\n") line++;
  return line;
}

function wordCount(text) {
  return text.split(/\s+/).filter(Boolean).length;
}

function decode(text) {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&hellip;/g, "…")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&middot;/g, "·");
}

function blank(match) {
  return match.replace(/[^\n]/g, " ");
}

// Returns visible strings in document order, with the tag they sit in.
export function extract(source, ext) {
  const styles = [];
  let body = source.replace(/<!--[\s\S]*?-->/g, blank);
  body = body.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (m, css, off) => {
    styles.push({ css, offset: off });
    return blank(m);
  });
  body = body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, blank);
  if (ext !== ".html" && ext !== ".htm") {
    // Drop JS outside markup in component files: keep from the first tag on.
    body = body.replace(/\{\/\*[\s\S]*?\*\/\}/g, blank);
  }

  const strings = [];
  const stack = [];
  const tagRe =
    /<\/?([A-Za-z][\w.:-]*)((?:[^>"'{]|"[^"]*"|'[^']*'|\{[^}]*\})*)>/g;
  let last = 0;
  let match = tagRe.exec(body);
  const pushText = (raw, offset) => {
    let text = raw;
    if (ext !== ".html" && ext !== ".htm")
      text = text.replace(/\{[^}]*\}/g, " ");
    text = decode(text).replace(/\s+/g, " ").trim();
    if (!text || !/[\p{L}\p{N}]/u.test(text)) return;
    const parent = stack[stack.length - 1] || { tag: "", cls: "" };
    strings.push({
      text,
      offset,
      tag: parent.tag,
      cls: parent.cls,
      kind: "text",
    });
  };
  while (match) {
    pushText(body.slice(last, match.index), last);
    const [whole, rawName, attrs] = match;
    const name = rawName.toLowerCase();
    const closing = whole.startsWith("</");
    const selfClosing = /\/\s*>$/.test(whole) || VOID.has(name);
    if (closing) {
      const at = stack.map((s) => s.tag).lastIndexOf(name);
      if (at >= 0) stack.length = at;
    } else {
      const cls = (attrs.match(
        /\b(?:class|className)\s*=\s*["']([^"']*)["']/,
      ) || [])[1];
      for (const attr of TEXT_ATTRS) {
        const am = attrs.match(
          new RegExp(`\\b${attr}\\s*=\\s*["']([^"']+)["']`),
        );
        if (am)
          strings.push({
            text: decode(am[1]).trim(),
            offset: match.index,
            tag: name,
            cls: cls || "",
            kind: attr,
          });
      }
      const inline = attrs.match(/\bstyle\s*=\s*"([^"]*)"/);
      if (inline)
        styles.push({
          css: `${name}${cls ? `.${cls.trim().split(/\s+/).join(".")}` : ""} { ${inline[1]} }`,
          offset: match.index,
        });
      if (!selfClosing) stack.push({ tag: name, cls: cls || "" });
    }
    last = match.index + whole.length;
    match = tagRe.exec(body);
  }
  pushText(body.slice(last), last);
  return { strings, styles };
}

const VOID = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);

// --- Colour ------------------------------------------------------------------

const NAMED = {
  red: "#ff0000",
  green: "#008000",
  lime: "#00ff00",
  orange: "#ffa500",
  yellow: "#ffff00",
  gold: "#ffd700",
  teal: "#008080",
  purple: "#800080",
  pink: "#ffc0cb",
  tomato: "#ff6347",
  coral: "#ff7f50",
  salmon: "#fa8072",
  crimson: "#dc143c",
  indigo: "#4b0082",
  violet: "#ee82ee",
  beige: "#f5f5dc",
  ivory: "#fffff0",
  khaki: "#f0e68c",
  sienna: "#a0522d",
  peru: "#cd853f",
};

function hexToRgb(hex) {
  let h = hex.slice(1);
  if (h.length === 3 || h.length === 4)
    h = h
      .slice(0, 3)
      .split("")
      .map((c) => c + c)
      .join("");
  h = h.slice(0, 6);
  return [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
}

function rgbToHsl([r, g, b]) {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s, l };
}

// Returns { h, s, l, chroma } for each colour in a declaration value.
export function colours(value) {
  const out = [];
  const v = value.toLowerCase();
  for (const m of v.matchAll(/#[0-9a-f]{3,8}\b/g))
    out.push(rgbToHsl(hexToRgb(m[0])));
  for (const m of v.matchAll(/rgba?\(([^)]*)\)/g)) {
    const n = m[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number.parseFloat);
    if (n.length >= 3) out.push(rgbToHsl(n.slice(0, 3)));
  }
  for (const m of v.matchAll(/hsla?\(([^)]*)\)/g)) {
    const n = m[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number.parseFloat);
    if (n.length >= 3) out.push({ h: n[0], s: n[1] / 100, l: n[2] / 100 });
  }
  for (const m of v.matchAll(/oklch\(([^)]*)\)/g)) {
    const n = m[1].split(/[\s,/]+/).filter(Boolean);
    const L = n[0]?.endsWith("%")
      ? Number.parseFloat(n[0]) / 100
      : Number.parseFloat(n[0]);
    const C = Number.parseFloat(n[1]);
    out.push({
      h: Number.parseFloat(n[2]),
      s: C > 0.03 ? Math.min(1, C * 4) : 0,
      l: L,
    });
  }
  for (const [name, hex] of Object.entries(NAMED))
    if (new RegExp(`(^|[\\s:,(])${name}($|[\\s;,)])`).test(v))
      out.push(rgbToHsl(hexToRgb(hex)));
  return out;
}

const chromatic = (c) => c.s >= 0.2 && c.l > 0.08 && c.l < 0.98;

function hueName(h) {
  if (h < 20 || h >= 340) return "red";
  if (h < 45) return "orange";
  if (h < 70) return "yellow";
  if (h < 165) return "green";
  if (h < 260) return "blue";
  return "purple";
}

function parseRules(css) {
  const rules = [];
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of clean.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim();
    const decls = {};
    for (const d of m[2].split(";")) {
      const i = d.indexOf(":");
      if (i > 0)
        decls[d.slice(0, i).trim().toLowerCase()] = d.slice(i + 1).trim();
    }
    rules.push({ selector, decls, index: m.index });
  }
  return rules;
}

const PILL = /(badge|pill|chip|tag|status|lozenge|label)/i;
const PANEL =
  /(panel|card|callout|aside|summary|box|well|sidebar|notice|banner|alert)/i;

function styleFindings(styles, source) {
  const findings = [];
  const pillHues = new Set();
  for (const { css, offset } of styles) {
    for (const rule of parseRules(css)) {
      const bg = colours(
        `${rule.decls.background || ""} ${rule.decls["background-color"] || ""}`,
      ).filter(chromatic);
      const borderDecl = Object.entries(rule.decls)
        .filter(([k]) => k.startsWith("border") && !k.includes("radius"))
        .map(([, v]) => v)
        .join(" ");
      const border = colours(borderDecl).filter(chromatic);
      const widths = [...borderDecl.matchAll(/(\d+(?:\.\d+)?)px/g)].map((w) =>
        Number(w[1]),
      );
      const line = lineAt(source, offset + rule.index);
      if (PILL.test(rule.selector) && (bg.length || border.length)) {
        const hue = hueName((bg[0] || border[0]).h);
        pillHues.add(hue);
        findings.push({
          line,
          pattern: 6,
          rule: "tinted-pill",
          severity: "flag",
          text: `${rule.selector} (${hue} ${bg.length ? "fill" : "border"})`,
          question:
            "A tinted pill or badge. Does the colour mean something? Show state with weight, icons, borders or opacity instead.",
        });
      } else if (
        PANEL.test(rule.selector) &&
        (bg.length || widths.some((w) => w >= 2))
      ) {
        findings.push({
          line,
          pattern: 6,
          rule: "heavy-panel",
          severity: "review",
          text: `${rule.selector} (${bg.length ? `${hueName(bg[0].h)} tinted fill` : "heavy border"})`,
          question:
            "A tinted or heavy panel. Does it deserve the same or more weight than the main content?",
        });
      }
    }
  }
  if (
    pillHues.size >= 2 &&
    ["red", "green", "orange", "yellow"].filter((h) => pillHues.has(h))
      .length >= 2
  ) {
    findings.push({
      line: 1,
      pattern: 6,
      rule: "traffic-light",
      severity: "flag",
      text: `pills in ${[...pillHues].join(", ")}`,
      question:
        "Traffic-light status colours. Keep colour for the one state that needs action.",
    });
  }
  return findings;
}

function eyebrowClasses(styles) {
  const classes = new Set();
  for (const { css } of styles)
    for (const rule of parseRules(css))
      if (/uppercase/i.test(rule.decls["text-transform"] || ""))
        for (const m of rule.selector.matchAll(/\.([\w-]+)/g))
          classes.add(m[1]);
  return classes;
}

// --- Structural string checks ------------------------------------------------

function contentWords(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w))
      .map((w) => w.replace(/(ies)$/, "y").replace(/s$/, "")),
  );
}

const HEADING = /^h[1-4]$/;
const INTERACTIVE = new Set([
  "a",
  "button",
  "label",
  "option",
  "select",
  "th",
  "td",
  "li",
]);
const EYEBROW_CLASS =
  /\b(eyebrow|kicker|overline|pre-?title|section-label|tagline)\b/i;

function structureFindings(strings, styles, source) {
  const findings = [];
  const upperClasses = eyebrowClasses(styles);
  for (let i = 0; i < strings.length; i++) {
    const s = strings[i];
    const next = strings[i + 1];
    // A short label right above a heading.
    if (
      next &&
      HEADING.test(next.tag) &&
      !HEADING.test(s.tag) &&
      wordCount(s.text) <= 4
    ) {
      const byClass =
        EYEBROW_CLASS.test(s.cls) ||
        s.cls.split(/\s+/).some((c) => upperClasses.has(c));
      const byCaps = /^[^a-z]*[A-Z]{3,}[^a-z]*$/.test(s.text);
      if (byClass || byCaps)
        findings.push({
          line: lineAt(source, s.offset),
          pattern: 2,
          rule: "eyebrow",
          severity: "flag",
          text: s.text,
          question:
            "An eyebrow label above a heading. Delete it (Impeccable bans it too).",
        });
    }
    // A heading and the line after it saying the same thing.
    if (HEADING.test(s.tag)) {
      const following = strings
        .slice(i + 1, i + 3)
        .find(
          (t) =>
            !HEADING.test(t.tag) &&
            t.kind === "text" &&
            !INTERACTIVE.has(t.tag),
        );
      if (following) {
        const a = contentWords(s.text);
        const b = contentWords(following.text);
        const shared = [...a].filter((w) => b.has(w)).length;
        if (
          a.size > 0 &&
          shared >= Math.max(1, Math.ceil(a.size * 0.6)) &&
          wordCount(following.text) <= 16
        )
          findings.push({
            line: lineAt(source, following.offset),
            pattern: 2,
            rule: "heading-repeat",
            severity: "flag",
            text: `${s.text} / ${following.text}`,
            question:
              "The line under the heading restates it. Cut the second line?",
          });
      }
    }
    // A label and the placeholder of the field after it saying the same thing.
    if (s.tag === "label" && s.kind === "text") {
      const ph = strings
        .slice(i + 1, i + 3)
        .find((t) => t.kind === "placeholder");
      if (ph) {
        const a = contentWords(s.text);
        const b = contentWords(ph.text);
        const shared = [...a].filter((w) => b.has(w)).length;
        if (a.size > 0 && shared >= Math.ceil(a.size * 0.6))
          findings.push({
            line: lineAt(source, ph.offset),
            pattern: 2,
            rule: "label-repeat",
            severity: "flag",
            text: `${s.text} / ${ph.text}`,
            question: "Label and placeholder say the same thing. Keep one.",
          });
      }
    }
  }
  // The same string three or more times.
  const counts = new Map();
  for (const s of strings) {
    if (wordCount(s.text) < 2 || s.text.length < 12) continue;
    const key = s.text.toLowerCase();
    if (!counts.has(key)) counts.set(key, []);
    counts.get(key).push(s);
  }
  for (const [, list] of counts)
    if (list.length >= 3)
      findings.push({
        line: lineAt(source, list[0].offset),
        pattern: 2,
        rule: "repeated-string",
        severity: "flag",
        text: `${list[0].text} (×${list.length})`,
        question: "The same string appears again and again. Show it once?",
      });
  // Two names for one concept.
  const words = new Map();
  for (const s of strings)
    for (const w of s.text.toLowerCase().match(/\p{L}+/gu) || []) {
      const stem = w.replace(/(ies)$/, "y").replace(/s$/, "");
      words.set(stem, (words.get(stem) || 0) + 1);
    }
  for (const group of SYNONYM_GROUPS) {
    const present = group.filter((g) => words.has(g));
    if (present.length >= 2)
      findings.push({
        line: 1,
        pattern: 5,
        rule: "synonyms",
        severity: "review",
        text: present.map((p) => `${p} ×${words.get(p)}`).join(", "),
        question: "Several names for what may be one concept. Pick one.",
      });
  }
  return findings;
}

// --- Driver ------------------------------------------------------------------

export function scanSource(source, file = "input.html") {
  const ext = path.extname(file).toLowerCase();
  if (STYLE_EXT.has(ext)) {
    return styleFindings([{ css: source, offset: 0 }], source).map((f) => ({
      file,
      ...f,
    }));
  }
  const { strings, styles } = extract(source, ext);
  const findings = [];
  for (const s of strings) {
    for (const rule of STRING_RULES) {
      const hit =
        typeof rule.test === "function"
          ? rule.test(s.text)
          : rule.test.test(s.text);
      if (hit)
        findings.push({
          line: lineAt(source, s.offset),
          pattern: rule.pattern,
          rule: rule.id,
          severity: rule.severity,
          text: s.text,
          question: rule.question,
        });
    }
  }
  findings.push(...structureFindings(strings, styles, source));
  findings.push(...styleFindings(styles, source));
  findings.sort((a, b) => a.line - b.line || a.pattern - b.pattern);
  return findings.map((f) => ({ file, ...f }));
}

function collect(target, out) {
  const stat = fs.statSync(target);
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(target)) {
      if (SKIP_DIRS.has(entry)) continue;
      collect(path.join(target, entry), out);
    }
  } else if (
    SOURCE_EXT.has(path.extname(target).toLowerCase()) ||
    STYLE_EXT.has(path.extname(target).toLowerCase())
  ) {
    out.push(target);
  }
}

function escapeCell(text) {
  return String(text).replace(/\|/g, "\\|").replace(/\n/g, " ");
}

function main(argv) {
  const json = argv.includes("--json");
  const targets = argv.filter((a) => !a.startsWith("--"));
  if (targets.length === 0) {
    console.error("Usage: node taste-scan.mjs <file-or-folder>... [--json]");
    return 1;
  }
  const files = [];
  try {
    for (const t of targets) collect(t, files);
  } catch (error) {
    console.error(`Can't read ${error.path || "target"}: ${error.message}`);
    return 1;
  }
  const findings = files.flatMap((f) =>
    scanSource(fs.readFileSync(f, "utf8"), f),
  );
  if (json) {
    console.log(JSON.stringify({ files: files.length, findings }, null, 2));
  } else if (findings.length === 0) {
    console.log(`taste-scan: 0 candidates in ${files.length} files.`);
  } else {
    console.log(
      "| File | Line | Pattern | Rule | Severity | String | Question |",
    );
    console.log("|---|---|---|---|---|---|---|");
    for (const f of findings)
      console.log(
        `| ${escapeCell(f.file)} | ${f.line} | ${f.pattern} | ${f.rule} | ${f.severity} | ${escapeCell(f.text)} | ${escapeCell(f.question)} |`,
      );
    console.log(
      `\ntaste-scan: ${findings.length} candidates in ${files.length} files. Confirm each on the rendered screen.`,
    );
  }
  return findings.length > 0 ? 2 : 0;
}

if (
  process.argv[1] &&
  fs.realpathSync(process.argv[1]) ===
    fs.realpathSync(fileURLToPath(import.meta.url))
) {
  process.exitCode = main(process.argv.slice(2));
}
