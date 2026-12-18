import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const TOKENS = readFileSync(join(process.cwd(), "src/lib/design-tokens.css"), "utf8");
const GLOBALS = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

/** Strip comments so only real declarations are asserted. */
const DECLARATIONS = TOKENS.replace(/\/\*[\s\S]*?\*\//g, "");

const THEME_BLOCK = (() => {
  const match = GLOBALS.match(/@theme\s+inline\s*\{([\s\S]*?)\n\}/);
  if (!match) throw new Error("@theme inline block not found in globals.css");
  return match[1];
})();

const DARK_BLOCK = (() => {
  const match = TOKENS.match(/\[data-theme=['"]dark['"]\]\s*\{([\s\S]*?)\n\}/);
  if (!match) throw new Error("[data-theme='dark'] block not found in design-tokens.css");
  return match[1].replace(/\/\*[\s\S]*?\*\//g, "");
})();

function token(name: string): string {
  const match = DECLARATIONS.match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`token --${name} not found in design-tokens.css`);
  return match[1].trim();
}

function sourceFiles(dir = join(process.cwd(), "src")): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    if (!/\.tsx?$/.test(entry.name)) return [];
    return /\.test\.tsx?$/.test(entry.name) ? [] : [path];
  });
}

describe("Vercel/Geist design tokens", () => {
  it("pins the auth palette to the monochrome control", () => {
    expect(token("auth-bg")).toBe("#FFFFFF");
    expect(token("auth-ink")).toBe("#000000");
    expect(token("auth-ink-soft")).toBe("#666666");
    expect(token("auth-ink-muted")).toBe("#8F8F8F");
    expect(token("auth-line")).toBe("#EAEAEA");
    expect(token("auth-line-strong")).toBe("#D4D4D4");
    expect(token("auth-btn")).toBe("#000000");
    expect(token("auth-btn-hover")).toBe("#333333");
    expect(token("auth-btn-fg")).toBe("#FFFFFF");
    expect(token("auth-glass")).toBe("rgba(0, 0, 0, 0.04)");
  });

  it("reuses the global primary as the auth primary", () => {
    expect(token("auth-btn").toLowerCase()).toBe(token("color-primary").toLowerCase());
    expect(token("auth-btn-hover").toLowerCase()).toBe(
      token("color-primary-hover").toLowerCase()
    );
  });

  it("does not shadow the shadcn --color-accent alias", () => {
    expect(DECLARATIONS).not.toMatch(/--color-accent\s*:/);
  });

  it("makes auth follow the dark theme", () => {
    // Vercel's login flips to a black canvas with a near-white control.
    expect(DARK_BLOCK).toMatch(/--auth-bg:\s*#000000;/);
    expect(DARK_BLOCK).toMatch(/--auth-btn:\s*#EDEDED;/);
  });

  it("loads Geist for Latin and keeps CJK fallbacks", () => {
    const sans = token("font-family-sans");
    expect(sans).toContain("var(--font-geist-sans)");
    expect(sans).toContain("PingFang SC");
    expect(sans).toContain("Noto Sans SC");

    // The serif alias must resolve to the same sans stack: the Vercel UI has
    // no serif, so a legacy class cannot reintroduce one.
    expect(token("font-family-serif")).toContain("var(--font-geist-sans)");
    expect(THEME_BLOCK).toMatch(/--font-serif:\s*var\(--font-family-serif\);/);
    expect(THEME_BLOCK).not.toMatch(/--font-serif:\s*var\(--font-serif\)/);
  });

  it("pins the monochrome surface ladder", () => {
    expect(token("color-bg-layout")).toBe("#FFFFFF");
    expect(token("color-bg-container")).toBe("#FFFFFF");
    expect(token("color-border")).toBe("#EAEAEA");
    expect(token("color-text")).toBe("#000000");
  });

  it("keeps blue for info and links, not the primary", () => {
    const info = token("color-info").toLowerCase();
    expect(info).toBe("#0070f3");
    expect(info).not.toBe(token("color-primary").toLowerCase());
  });

  it("gives controls and containers different radii", () => {
    expect(token("rounding-sm")).toBe("6px");
    expect(token("rounding-base")).toBe("6px");
    expect(token("rounding-lg")).toBe("8px");
    expect(token("rounding-xl")).toBe("12px");
  });

  it("inverts the primary control in dark mode", () => {
    const darkPrimaryOn = DARK_BLOCK.match(/--color-primary-on:\s*([^;]+);/);
    expect(darkPrimaryOn?.[1].trim()).toBe("#0A0A0A");
    expect(token("color-primary-on")).toBe("#FFFFFF");
    expect(DARK_BLOCK).toMatch(/--color-bg-layout:\s*#000000;/);
  });

  it("drives table density from one metric set", () => {
    expect(token("table-row-height")).toBe("44px");
    expect(token("table-font-size")).toBe("14px");

    const compact = DECLARATIONS.match(/\[data-density=['"]compact['"]\]\s*\{([\s\S]*?)\n\}/);
    expect(compact?.[1]).toMatch(/--table-row-height:\s*36px;/);
    expect(compact?.[1]).toMatch(/--table-font-size:\s*12px;/);
  });

  it("defines every auth token that the source still references", () => {
    const referenced = new Set<string>();
    for (const file of sourceFiles()) {
      const content = readFileSync(file, "utf8");
      for (const match of content.matchAll(/var\(--((?:auth|color-brand)[a-z0-9-]*)\)/g)) {
        referenced.add(match[1]);
      }
    }

    expect(referenced.size).toBeGreaterThan(0);
    for (const name of referenced) {
      expect(DECLARATIONS, `--${name} 被引用但未定义`).toMatch(new RegExp(`--${name}\\s*:`));
    }
  });
});
