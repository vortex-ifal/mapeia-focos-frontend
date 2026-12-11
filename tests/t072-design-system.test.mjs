import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(path.join(root, "src/app/globals.css"), "utf8");
const layout = readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");

function collectSourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return collectSourceFiles(fullPath);
    }
    if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts")) {
      return [fullPath];
    }
    return [];
  });
}

const sourceFiles = collectSourceFiles(path.join(root, "src"));

function linearize(channel) {
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex) {
  return [0.2126, 0.7152, 0.0722].reduce(
    (acc, weight, index) =>
      acc +
      weight *
        linearize(parseInt(hex.slice(index * 2 + 1, index * 2 + 3), 16) / 255),
    0,
  );
}

function contrastRatio(foreground, background) {
  const [lighter, darker] = [
    relativeLuminance(foreground),
    relativeLuminance(background),
  ].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

test("T072 - Atkinson Hyperlegible Next is configured globally via next/font", () => {
  assert.match(layout, /Atkinson_Hyperlegible_Next/);
  assert.match(layout, /variable:\s*"--font-atkinson"/);
  assert.match(layout, /<html[^>]*className=\{atkinson\.variable\}/);
  assert.match(css, /--font-sans:\s*var\(--font-atkinson\)/);
  assert.match(css, /--toastify-font-family:\s*var\(--font-atkinson\)/);
});

test("T072 - Typography scale defines size and line-height tokens", () => {
  const scale = [
    ["display", 40, 48],
    ["h1", 32, 38],
    ["h2", 26, 32],
    ["h3", 20, 26],
    ["h4", 16, 24],
    ["body", 16, 24],
    ["body-sm", 14, 20],
    ["label", 13, 18],
    ["caption", 12, 16],
  ];

  for (const [name, size, lineHeight] of scale) {
    assert.ok(css.includes(`--text-mf-${name}: ${size}px;`), name);
    assert.ok(
      css.includes(`--text-mf-${name}--line-height: ${lineHeight}px;`),
      name,
    );
  }

  assert.match(css, /\.mf-protocol/);
});

test("T072 - Color, spacing, radius, shadow tokens and shared primitives exist", () => {
  const colorTokens = [
    "canvas",
    "surface",
    "subtle",
    "border",
    "ink",
    "ink-strong",
    "muted",
    "placeholder",
    "primary",
    "primary-hover",
    "primary-soft",
    "info",
    "info-soft",
    "warning",
    "warning-soft",
    "warning-text",
    "danger",
    "danger-soft",
    "success",
    "success-soft",
  ];
  for (const token of colorTokens) {
    assert.ok(css.includes(`--color-mf-${token}:`), token);
  }

  for (const space of ["1", "2", "3", "4", "5", "6", "8"]) {
    assert.ok(css.includes(`--spacing-mf-${space}:`), `spacing-mf-${space}`);
  }

  for (const radius of ["sm", "md", "lg", "full"]) {
    assert.ok(css.includes(`--radius-mf-${radius}:`), `radius-mf-${radius}`);
  }

  for (const shadow of ["floating", "overlay"]) {
    assert.ok(css.includes(`--shadow-mf-${shadow}:`), `shadow-mf-${shadow}`);
  }

  const primitives = [
    "mf-button",
    "mf-button-primary",
    "mf-button-secondary",
    "mf-field",
    "mf-card",
    "mf-badge",
    "mf-banner",
    "mf-empty-state",
    "mf-skeleton",
  ];
  for (const primitive of primitives) {
    assert.ok(css.includes(`.${primitive}`), primitive);
  }
});

test("T072 - Official text/background pairs meet WCAG AA contrast (>= 4.5:1)", () => {
  const pairs = [
    ["#FFFFFF", "#C94F32"],
    ["#FFFFFF", "#B9472E"],
    ["#171717", "#FBF8F2"],
    ["#716B67", "#FBF8F2"],
    ["#716B67", "#FFFFFF"],
    ["#716B67", "#F4EFE6"],
    ["#666666", "#FFFFFF"],
    ["#81540D", "#FAEBC8"],
    ["#584A57", "#EEE8ED"],
    ["#9D352D", "#F8E3E0"],
    ["#236B4D", "#E7F3EB"],
  ];

  for (const [fg, bg] of pairs) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(ratio >= 4.5, `${fg} on ${bg}: ${ratio.toFixed(2)}`);
  }
});

test("T072 - Components and controllers avoid duplicated official hex tokens", () => {
  const duplicatedHexInClass =
    /#(?:C94F32|B9472E|E9E0D4|171717|FBF8F2|F4EFE6|716B67|584A57|EEE8ED|9A6510|FAEBC8|9D352D|F8E3E0|236B4D|E7F3EB)\]/i;

  for (const file of sourceFiles) {
    const source = readFileSync(file, "utf8");
    assert.ok(!source.includes("--mf-"), `Invalid double hyphen in ${file}`);
    assert.ok(
      !duplicatedHexInClass.test(source),
      `Duplicated official hex token in ${file}`,
    );
  }
});
