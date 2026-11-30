import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function walk(
  dir: string,
  accept: (file: string) => boolean,
  acc: string[] = []
): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, accept, acc);
    else if (accept(full)) acc.push(full);
  }
  return acc;
}

const isTest = (file: string) => /\.(test|spec)\.[^.]+$/.test(file);
const toPosix = (file: string) => file.split(sep).join("/");

/**
 * 用户能看到的源码范围：页面、通用组件、布局，以及 feature 里的
 * 组件 / hooks / lib（toast、状态文案都在这里）。API services 与契约不扫，
 * 它们的路径和注释本来就不是 UI 文案。
 */
function userFacingFiles(): string[] {
  return [
    ...walk(join(ROOT, "src/app"), (f) => f.endsWith(".tsx") && !isTest(f)),
    ...walk(join(ROOT, "src/components"), (f) => f.endsWith(".tsx") && !isTest(f)),
    ...walk(join(ROOT, "src/layouts"), (f) => f.endsWith(".tsx") && !isTest(f)),
    ...walk(join(ROOT, "src/features"), (f) => f.endsWith(".tsx") && !isTest(f)),
    ...walk(
      join(ROOT, "src/features"),
      (f) =>
        f.endsWith(".ts") &&
        !isTest(f) &&
        (toPosix(f).includes("/hooks/") || toPosix(f).includes("/lib/"))
    ),
  ];
}

function stripComments(source: string): string {
  return source
    .replace(/\r\n/g, "\n")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => line.replace(/^\s*\/\/.*$/, ""))
    .join("\n");
}

const RULES: Array<[string, RegExp]> = [
  ["HTTP 方法 + 路径", /\b(?:GET|POST|PUT|PATCH|DELETE)\s+\/[A-Za-z]/],
  ["以 /api/ 开头的字符串", /["'`]\/api\//],
  ["数据来自", /数据来自/],
  ["接口为", /接口为/],
  ["待后端上线", /待后端上线/],
  ["后端", /后端/],
  ["OpenAPI", /OpenAPI/],
  ["批次 2", /批次\s*2/],
  ["inv_log", /inv_log/],
  ["mock 文案", /mock\s*(?:演示|数据)|（mock）|\(mock\)/i],
];

describe("user-facing copy", () => {
  it("does not expose API paths, backend jargon or mock labels", () => {
    const violations: string[] = [];

    for (const file of userFacingFiles()) {
      const code = stripComments(readFileSync(file, "utf8"));
      for (const [name, pattern] of RULES) {
        const match = code.match(pattern);
        if (match) {
          violations.push(
            `${toPosix(relative(ROOT, file))} -> [${name}] ${match[0]}`
          );
        }
      }
    }

    expect(violations).toEqual([]);
  });
});