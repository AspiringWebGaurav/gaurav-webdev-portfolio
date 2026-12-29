import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "src");
const EXCLUDED_FILES = new Set([
  path.normalize(path.join(SRC_DIR, "lib", "contact", "email-templates.ts")),
  path.normalize(path.join(SRC_DIR, "components", "ui", "new-tab-link.tsx")),
  path.normalize(path.join(SRC_DIR, "components", "legal", "MarkdownLegalRenderer.tsx")),
]);

const EXCLUDED_PREFIXES = [
  path.normalize(path.join(SRC_DIR, "app", "admin")) + path.sep,
  path.normalize(path.join(SRC_DIR, "app", "api", "admin")) + path.sep,
  path.normalize(path.join(SRC_DIR, "app", "api", "whatsapp")) + path.sep,
  path.normalize(path.join(SRC_DIR, "components", "admin")) + path.sep,
  path.normalize(path.join(SRC_DIR, "lib", "email")) + path.sep,
  path.normalize(path.join(SRC_DIR, "lib", "whatsapp")) + path.sep,
];

function isExcluded(fullPath) {
  const normalized = path.normalize(fullPath);
  if (EXCLUDED_FILES.has(normalized)) return true;
  return EXCLUDED_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else if (/\.(tsx|ts|jsx|js)$/.test(entry.name)) {
      if (!isExcluded(full)) {
        results.push(full);
      }
    }
  }
  return results;
}

function getLineNumber(content, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (content.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function extractOpeningTag(content, startIndex) {
  let braceDepth = 0;
  let quote = null;
  for (let i = startIndex; i < content.length; i += 1) {
    const ch = content[i];
    const prev = content[i - 1];
    if (quote) {
      if (ch === quote && prev !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "{") {
      braceDepth += 1;
      continue;
    }
    if (ch === "}") {
      braceDepth = Math.max(0, braceDepth - 1);
      continue;
    }
    if (ch === ">" && braceDepth === 0) {
      return content.slice(startIndex, i + 1);
    }
  }
  return content.slice(startIndex, startIndex + 200);
}

function extractHrefValue(tag) {
  const staticMatch = tag.match(/\bhref\s*=\s*(["'])([^"']*)\1/);
  if (staticMatch) return { kind: "static", value: staticMatch[2] };

  const exprMatch = tag.match(/\bhref\s*=\s*\{([^}]+)\}/);
  if (exprMatch) {
    const expr = exprMatch[1].trim();
    if (/^`#/.test(expr)) return { kind: "hash-template", value: expr };
    return { kind: "dynamic", value: expr };
  }
  return null;
}

const KNOWN_DATA_HASH_CHECKERS = [
  {
    expr: /^HERO_OPENING\.(primaryCta|secondaryCta)\.href$/,
    verify: (portfolioSrc) => {
      const primary = portfolioSrc.match(/primaryCta:\s*\{[^}]*href:\s*"([^"]+)"/);
      const secondary = portfolioSrc.match(/secondaryCta:\s*\{[^}]*href:\s*"([^"]+)"/);
      return (
        Boolean(primary?.[1]?.startsWith("#")) &&
        Boolean(secondary?.[1]?.startsWith("#"))
      );
    },
  },
];

const portfolioDataPath = path.join(SRC_DIR, "data", "portfolio.ts");
const portfolioDataSrc = fs.existsSync(portfolioDataPath)
  ? fs.readFileSync(portfolioDataPath, "utf8")
  : "";

const violations = [];
let totalAnchors = 0;
let samePageHashCount = 0;
let newTabLinkCount = 0;

for (const file of walk(SRC_DIR)) {
  const content = fs.readFileSync(file, "utf8");
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");

  const newTabMatches = content.match(/<NewTabLink\b/g);
  if (newTabMatches) {
    newTabLinkCount += newTabMatches.length;
  }

  const tagRegex = /<(a|Link)(?=[\s>])/g;
  let match;
  while ((match = tagRegex.exec(content)) !== null) {
    const tagName = match[1];
    const tag = extractOpeningTag(content, match.index);
    const line = getLineNumber(content, match.index);
    totalAnchors += 1;

    const hrefInfo = extractHrefValue(tag);
    if (!hrefInfo) continue;

    // Guaranteed same-page hash fragment anchors stay smooth-scroll.
    if (
      (hrefInfo.kind === "static" && hrefInfo.value.startsWith("#")) ||
      hrefInfo.kind === "hash-template"
    ) {
      samePageHashCount += 1;
      continue;
    }

    // Data-backed HERO_OPENING CTAs verified directly against src/data/portfolio.ts.
    if (hrefInfo.kind === "dynamic") {
      const dataChecker = KNOWN_DATA_HASH_CHECKERS.find((c) =>
        c.expr.test(hrefInfo.value)
      );
      if (dataChecker && dataChecker.verify(portfolioDataSrc)) {
        samePageHashCount += 1;
        continue;
      }

      // Guarded else-branch of `opensNewTab ? <NewTabLink ...> : <a ...>`
      const preceding = content.slice(Math.max(0, match.index - 500), match.index);
      if (/opensNewTab\s*\?\s*\(\s*<NewTabLink[\s\S]*?\)\s*:\s*\(\s*$/.test(preceding)) {
        samePageHashCount += 1;
        continue;
      }
    }

    const hasTargetBlank = /\btarget\s*=\s*["']_blank["']/.test(tag);
    const hasNoopener = /\brel\s*=\s*["'][^"']*noopener[^"']*noreferrer[^"']*["']/.test(tag);

    if (!hasTargetBlank || !hasNoopener) {
      violations.push({
        file: rel,
        line,
        tagName,
        href: hrefInfo.value,
        reason: !hasTargetBlank
          ? 'Missing target="_blank" (or use <NewTabLink>)'
          : 'Missing rel="noopener noreferrer" (or use <NewTabLink>)',
      });
    }
  }
}

console.log(
  `[audit:links] Scanned ${SRC_DIR}: ${newTabLinkCount} <NewTabLink>, ${samePageHashCount} same-page #hash, ${totalAnchors} raw <a>/<Link> tags checked.`
);

if (violations.length > 0) {
  console.error(`\n[audit:links] FAIL — ${violations.length} violation(s) found:\n`);
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line} <${v.tagName} href="${v.href}"> — ${v.reason}`);
  }
  process.exit(1);
}

console.log("[audit:links] PASS — All non-hash links follow the strict new-tab policy.");
