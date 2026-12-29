#!/usr/bin/env node
// Deterministic checks for the taste patterns in taste.md.
//
//   node taste-scan.mjs <file-or-folder>... [--json]
//
// Reads HTML, JSX, TSX, Vue, Svelte and Astro files, pulls out the visible
// strings and the styles, and flags candidates for patterns 1-6 and 8. Every
// hit is a candidate: confirm it on the rendered screen before reporting it.
// Rows from one .map() appear once in source, so the rules that count repeats
// see them only in rendered HTML. The element rules also skip text that code
// picks, such as {late ? "Overdue" : "On time"}.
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
  "default-badge",
  "arrow-label",
  "raw-enum",
  "sparkle-icon",
  "mixed-dates",
  "row-link",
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

const TAG_RE =
  /<\/?([A-Za-z][\w.:-]*)((?:[^>"'{]|"[^"]*"|'[^']*'|\{[^}]*\})*)>/g;

const isHtml = (ext) => ext === ".html" || ext === ".htm";

// Returns visible strings in document order, with the tag they sit in, the
// styles, and the source with comments, styles and scripts blanked.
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
  const tagRe = new RegExp(TAG_RE);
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
  return { strings, styles, body };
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

const RIGHT_ARROW_ICON = /^(?:Icon)?Arrow(?:Narrow|Long|Small)?Right(?:Icon)?$/;

function decodeArrows(text) {
  return text
    .replace(/&rarr;|&#8594;|&#x2192;/gi, "→")
    .replace(/&nearr;|&#8599;|&#x2197;/gi, "↗");
}

// Splits HTML into open, close and text tokens.
function* htmlTokens(body) {
  const text = (from, to) => ({
    type: "text",
    text: body.slice(from, to).replace(/\{\{[^}]*\}\}|\{%[^%]*%\}/g, " "),
    offset: from,
  });
  let last = 0;
  for (const match of body.matchAll(TAG_RE)) {
    yield text(last, match.index);
    const [whole, raw, source] = match;
    last = match.index + whole.length;
    const name = raw.toLowerCase();
    if (whole.startsWith("</")) yield { type: "close", name };
    else {
      const attrs = {};
      for (const m of source.matchAll(
        /([^\s"'<>/=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>=`]+?)(?=\/?$|\s))/g,
      ))
        attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4];
      const empty = /\/\s*>$/.test(whole) || VOID.has(name);
      yield { type: "open", name, attrs, empty, offset: match.index };
    }
  }
  yield text(last, body.length);
}

const TAG_NAME = /<([A-Za-z_$][\w$.:-]*)(?=[\s/<>])/y;
const CLOSE_TAG = /<\/\s*([\w$.:-]*)\s*>/y;
const ATTR_NAME = /[^\s"'<>/={}]+/y;
const REGEX = /\/(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[a-z]*/y;
const WORD = /[\w$]+/y;
// A child that is only a string, such as {"On time"}.
const STRING_CHILD = /\{\s*(["'`])((?:(?!\1)[^\\\n{}])*)\1\s*\}/y;
const BLOCK_END = /\{\s*\/\w+\s*\}/y;
// After one of these, "<" starts an element and "/" starts a regex.
const BEFORE_VALUE =
  /^(?:|[([{,;=:?&|!>+\-*%~^]|return|default|case|yield|await|else|do|typeof|in|of)$/;

// Splits a component file into the same tokens. It tracks whether it is in
// code, a tag or text, so comments, strings, comparisons and TypeScript type
// arguments don't count as elements. JSX and TSX start in code. Vue, Svelte
// and Astro start in markup.
//
// In code, <T>(row: T) looks like a tag. JSX always closes its tags, so a tag
// that never closes was a type parameter, and reading goes on from there.
function componentTokens(source, ext) {
  const tokens = [];
  const end = source.length;
  const lastClose = new Map();
  for (const m of source.matchAll(new RegExp(CLOSE_TAG, "g")))
    lastClose.set(m[1], m.index);
  const notElements = new Set();
  let i = 0;
  const at = (re) => {
    re.lastIndex = i;
    return re.exec(source);
  };
  const skipPast = (text) => {
    const found = source.indexOf(text, i);
    i = found < 0 ? end : found + text.length;
  };
  const skipString = (quote) => {
    for (i++; i < end && source[i] !== quote && source[i] !== "\n"; i++)
      if (source[i] === "\\") i++;
    i++;
  };
  const skipTemplate = () => {
    for (i++; i < end && source[i] !== "`"; )
      if (source[i] === "\\") i += 2;
      else if (source.startsWith("${", i)) {
        i += 2;
        code();
      } else i++;
    i++;
  };
  const skipComment = () => {
    if (source.startsWith("//", i)) skipPast("\n");
    else if (source.startsWith("/*", i)) skipPast("*/");
    else return false;
    return true;
  };
  const skipTypeArguments = () => {
    let depth = 0;
    do {
      if (source.startsWith("=>", i)) i++;
      else if (source[i] === "<") depth++;
      else if (source[i] === ">") depth--;
      i++;
    } while (i < end && depth > 0);
  };
  const isTag = () => source.startsWith("<>", i) || at(TAG_NAME);
  // Reads one element in code. Steps back if it never closes.
  const readElement = () => {
    const from = i;
    const count = tokens.length;
    if (!notElements.has(from) && isTag() && markup(false)) return true;
    notElements.add(from);
    tokens.length = count;
    i = from;
    return false;
  };

  // Reads code up to the "}" that closes it, or to the end of the file.
  function code() {
    let depth = 0;
    let previous = "";
    while (i < end) {
      const c = source[i];
      if (/\s/.test(c)) {
        i++;
        continue;
      }
      if (skipComment()) continue;
      const word = at(WORD);
      if (word) {
        previous = word[0];
        i += previous.length;
        continue;
      }
      const wantsValue = BEFORE_VALUE.test(previous);
      previous = c;
      if (c === '"' || c === "'") skipString(c);
      else if (c === "`") skipTemplate();
      else if (c === "<" && wantsValue && readElement()) previous = ")";
      else if (c === "/" && wantsValue && at(REGEX)) {
        i += at(REGEX)[0].length;
        previous = ")";
      } else {
        i++;
        if (c === "{") depth++;
        if (c === "}" && depth-- === 0) return;
      }
    }
  }

  // Reads one opening tag, and returns its name if it still needs a close.
  function openTag() {
    const offset = i;
    const name = at(TAG_NAME)[1];
    i += name.length + 1;
    if (source[i] === "<") skipTypeArguments();
    const attrs = {};
    let empty = VOID.has(name);
    while (i < end && source[i] !== ">") {
      if (skipComment()) continue;
      const attr = at(ATTR_NAME);
      if (source[i] === "{") {
        i++;
        code();
      } else if (attr) {
        i += attr[0].length;
        const equals = at(/\s*=\s*/y);
        if (!equals) continue;
        i += equals[0].length;
        const key = attr[0] === "className" ? "class" : attr[0];
        const literal = at(STRING_CHILD);
        const quote = source[i];
        if (literal) {
          attrs[key] = literal[2];
          i += literal[0].length;
        } else if (quote === '"' || quote === "'") {
          const from = ++i;
          skipPast(quote);
          attrs[key] = source.slice(from, i - 1);
        } else if (quote !== "{") {
          const bare = at(/[^\s"'<>=`]+?(?=\/?>|\s|$)/y);
          if (bare) {
            attrs[key] = bare[0];
            i += bare[0].length;
          }
        }
      } else {
        if (source.startsWith("/>", i)) empty = true;
        i++;
      }
    }
    i++;
    tokens.push({ type: "open", name, attrs, empty, offset });
    return empty ? undefined : name;
  }

  // Reads elements and text until the first element closes, and returns
  // whether it did. A whole template is read to the end of the file.
  function markup(wholeFile) {
    const open = [];
    let text = "";
    let offset = i;
    const flush = () => {
      if (text.trim()) tokens.push({ type: "text", text, offset });
      text = "";
    };
    while (i < end) {
      if (!text) offset = i;
      const close = at(CLOSE_TAG);
      const child = at(STRING_CHILD);
      if (close) {
        flush();
        tokens.push({ type: "close", name: close[1] });
        i += close[0].length;
        const from = open.lastIndexOf(close[1]);
        if (from >= 0) open.length = from;
      } else if (source.startsWith("<>", i)) {
        flush();
        i += 2;
        open.push("");
        if (!wholeFile && !(lastClose.get("") >= i)) return false;
      } else if (at(TAG_NAME)) {
        flush();
        const name = openTag();
        if (name) open.push(name);
        if (!wholeFile && name && !(lastClose.get(name) >= i)) return false;
      } else if (child) {
        text += child[2];
        i += child[0].length;
        continue;
      } else if (
        source[i] === "{" &&
        (ext !== ".vue" || source[i + 1] === "{")
      ) {
        flush();
        const block = at(BLOCK_END);
        i += block ? block[0].length : 1;
        if (!block) code();
        continue;
      } else {
        text += source[i++];
        continue;
      }
      if (!wholeFile && open.length === 0) return true;
    }
    flush();
    return false;
  }

  if (ext === ".jsx" || ext === ".tsx") while (i < end) code();
  else {
    const frontmatter = ext === ".astro" && at(/\s*---[\s\S]*?\n---/y);
    if (frontmatter) i = frontmatter[0].length;
    markup(true);
  }
  return tokens;
}

// Walks the elements in a cleaned body. extract() keeps only the direct parent
// of each string. This keeps the raw component name, every ancestor, and the
// visible text inside each element, where a right-arrow icon counts as "→".
export function walk(body, ext) {
  const nodes = [];
  const texts = [];
  const open = [];
  const tokens = isHtml(ext) ? htmlTokens(body) : componentTokens(body, ext);
  for (const token of tokens) {
    if (token.type === "text") {
      const text = decode(decodeArrows(token.text)).replace(/\s+/g, " ").trim();
      // The title of an SVG names it for screen readers. It isn't on screen.
      const hidden = open.some(
        (n, at) => n.name === "svg" && open[at + 1]?.name === "title",
      );
      if (!text || hidden) continue;
      for (const node of open) node.parts.push(text);
      texts.push({ text, offset: token.offset, ancestors: [...open] });
    } else if (token.type === "close") {
      const at = open.map((n) => n.name).lastIndexOf(token.name);
      if (at < 0) continue;
      open[at].closed = true;
      open.length = at;
    } else {
      const { name, attrs, offset } = token;
      const node = {
        name,
        attrs,
        offset,
        closed: false,
        parts: [],
        ancestors: [...open],
      };
      nodes.push(node);
      if (RIGHT_ARROW_ICON.test(name)) for (const n of open) n.parts.push("→");
      if (!token.empty) open.push(node);
    }
  }
  for (const node of nodes) node.text = node.parts.join(" ");
  return { nodes, texts };
}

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

function structureFindings(strings, styles, source, reported) {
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
    if (reported.has(key)) continue;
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

// --- Element checks ----------------------------------------------------------

const ACTION = new Set(["a", "button", "Link", "Button"]);
const CODE = new Set(["code", "pre", "kbd", "samp"]);
const FORM = new Set(["input", "select", "textarea", "form", "meta"]);
const MATERIAL_ICON = /\bmaterial-(?:icons|symbols)/;

const BADGE_CLASS = /(?:^|[-_])(?:badge|pill|chip|tag|lozenge)$/i;
const BADGE_COMPONENT =
  /^[A-Z]\w*(?:Badge|Pill|Chip|Tag|Lozenge)$|^(?:Badge|Pill|Chip|Tag|Lozenge)$/;
// A status that names a problem earns its badge, however often it appears.
const PROBLEM =
  /\b(?:overdue|late|failed|error|blocked|expired|missing|urgent|declined)\b/i;

const SEQUENCE =
  /^(?:go to )?(?:next|previous|newer|older|later|earlier)(?=\s|→|$)/i;
const VAGUE_LINK = /^(?:view|open|details|view details|see details)$/i;

const RAW_ENUM =
  /(?<![\w./@#-])(?:[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+|[a-z][a-z0-9]*(?:_[a-z0-9]+)+)(?![\w/@-]|\.\w)/;

const URL_RE = /\bhttps?:\/\/\S+/g;

const SPARKLE_NAME = /[Ss]parkles?(?![a-z])/;
const SPARKLE_TOKEN = /(?:^|[-_:#/])sparkles?(?:$|[-_])/i;

const MONTH =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
// One pass, left to right, so "12 April 10:00" is one date and not two.
const DATE_RE = new RegExp(
  [
    "(?<iso>\\b\\d{4}-\\d{2}-\\d{2}\\b)",
    "(?<slashes>\\b\\d{1,2}/\\d{1,2}/(?:\\d{4}|\\d{2})\\b)",
    `(?<dayMonth>\\b\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH}\\b)`,
    `(?<monthDay>\\b${MONTH}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?!:))`,
  ].join("|"),
  "g",
);

const badgeFamily = (node) =>
  BADGE_COMPONENT.test(node.name)
    ? node.name
    : (node.attrs.class || "").split(/\s+/).find((c) => BADGE_CLASS.test(c));

function isSparkle({ name, attrs, text }) {
  if (/^[A-Z]/.test(name) && SPARKLE_NAME.test(name)) return true;
  if (FORM.has(name)) return false;
  const classes = attrs.class || "";
  if (MATERIAL_ICON.test(classes) && text === "auto_awesome") return true;
  if (
    /^(?:i|span|svg)$/.test(name) &&
    classes.split(/\s+/).some((c) => SPARKLE_TOKEN.test(c))
  )
    return true;
  return Object.entries(attrs).some(
    ([key, value]) =>
      SPARKLE_TOKEN.test(value) &&
      (key === "icon" ||
        /^data-(?:\w+-)?(?:icon|lucide|feather)$/.test(key) ||
        (key === "name" && /icon/i.test(name)) ||
        (/^(?:xlink:)?href$/.test(key) && name === "use")),
  );
}

function groupBy(items, keyOf) {
  const groups = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups.values()];
}

function elementFindings({ nodes, texts }, source) {
  const findings = [];
  const add = (offset, pattern, rule, text, question) =>
    findings.push({
      line: lineAt(source, offset),
      pattern,
      rule,
      severity: "review",
      text,
      question,
    });

  // The same badge on most rows marks the normal state.
  const badges = nodes.filter((n) => n.closed && n.text && badgeFamily(n));
  const outer = new Set(badges.flatMap((n) => n.ancestors));
  const innermost = badges.filter((n) => !outer.has(n));
  for (const family of groupBy(innermost, badgeFamily))
    for (const same of groupBy(family, (n) => n.text.toLowerCase()))
      if (
        same.length >= 3 &&
        same.length * 5 >= family.length * 3 &&
        !PROBLEM.test(same[0].text)
      )
        add(
          same[0].offset,
          1,
          "default-badge",
          `${same[0].text} (×${same.length} of ${family.length})`,
          "The same badge on most rows. Is this the normal state? Badge only the exception.",
        );

  // <Button asChild><Link>View</Link></Button> is one control, so skip a
  // wrapper that has the same label as the action inside it.
  const closed = nodes.filter((n) => n.closed && ACTION.has(n.name));
  const wrappers = new Set(
    closed.flatMap((n) => n.ancestors.filter((a) => a.text === n.text)),
  );
  const actions = closed.filter((n) => !wrappers.has(n));
  for (const { text, offset } of actions)
    if (/[\p{L}\p{N}].*→$/u.test(text) && !SEQUENCE.test(text))
      add(
        offset,
        1,
        "arrow-label",
        text,
        "An arrow on a button or link. Does it show direction, or is it decoration?",
      );

  const vague = actions.filter((n) => VAGUE_LINK.test(n.text));
  for (const same of groupBy(vague, (n) => n.text.toLowerCase()))
    if (same.length >= 3)
      add(
        same[0].offset,
        8,
        "row-link",
        `${same[0].text} (×${same.length})`,
        "The same small link on every row. Should the whole row open it?",
      );

  for (const node of nodes)
    if (isSparkle(node))
      add(
        node.offset,
        4,
        "sparkle-icon",
        `<${node.name}> sparkle icon`,
        "A sparkle icon. Use an icon for the action, or none.",
      );

  const copy = texts.filter(
    (t) =>
      !t.ancestors.some(
        (n) => CODE.has(n.name) || MATERIAL_ICON.test(n.attrs.class || ""),
      ),
  );
  for (const { text, offset } of copy)
    if (RAW_ENUM.test(text.replace(URL_RE, " ")))
      add(
        offset,
        3,
        "raw-enum",
        text,
        "A raw value from the code. Say it in the person's words.",
      );

  const formats = new Map();
  for (const { text, offset } of copy)
    for (const m of text.matchAll(DATE_RE)) {
      const kind = Object.keys(m.groups).find((k) => m.groups[k]);
      if (!formats.has(kind)) formats.set(kind, { sample: m[0], offset });
    }
  if (formats.size >= 2) {
    const samples = [...formats.values()];
    add(
      samples[1].offset,
      5,
      "mixed-dates",
      samples.map((f) => f.sample).join(", "),
      "Dates written in more than one format. Pick one, or state the rule for two.",
    );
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
  const { strings, styles, body } = extract(source, ext);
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
  const elements = elementFindings(walk(body, ext), source);
  findings.push(...elements);
  // row-link already covers its string, so repeated-string leaves it alone.
  const reported = new Set(
    elements
      .filter((f) => f.rule === "row-link")
      .map((f) => f.text.replace(/ \(×\d+\)$/, "").toLowerCase()),
  );
  findings.push(...structureFindings(strings, styles, source, reported));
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
