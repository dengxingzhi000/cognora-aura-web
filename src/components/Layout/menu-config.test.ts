import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  appMenuItems,
  filterMenuItems,
  getExpandedGroupKeys,
  getGroupChain,
  getParentGroupKey,
  matchMenuKey,
  type AppMenuItem,
} from "./menu-config";

const LOCALE_ROOT = join(process.cwd(), "src", "app", "[locale]");

/** Every navigable key, including groups that are pages themselves (`/finance`). */
function collectRouteKeys(items: AppMenuItem[], acc: string[] = []): string[] {
  for (const item of items) {
    if (item.key.startsWith("/")) acc.push(item.key);
    if (item.children?.length) collectRouteKeys(item.children, acc);
  }
  return acc;
}

function collectPathKeys(items: AppMenuItem[], acc: string[] = []): string[] {
  for (const item of items) {
    if (item.key.startsWith("/")) acc.push(item.key);
    if (item.children?.length) collectPathKeys(item.children, acc);
  }
  return acc;
}

function collectKeys(items: AppMenuItem[], acc: string[] = []): string[] {
  for (const item of items) {
    acc.push(item.key);
    if (item.children?.length) collectKeys(item.children, acc);
  }
  return acc;
}

/** Non-dynamic page routes under `(app)`, e.g. `/inventory/batches`. */
function listPageRoutes(dir: string, prefix = ""): string[] {
  const routes: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith("[")) continue;
    const route = `${prefix}/${entry.name}`;
    const childDir = join(dir, entry.name);
    if (existsSync(join(childDir, "page.tsx"))) routes.push(route);
    routes.push(...listPageRoutes(childDir, route));
  }
  return routes;
}

const allow = (...codes: string[]) => (code: string) => codes.includes(code);

describe("app menu routes", () => {
  it("exposes the three supplier pages under one group", () => {
    const group = appMenuItems.find(
      (item) => item.key === "group-supplier"
    ) as AppMenuItem | undefined;
    expect(group).toBeDefined();
    expect(group?.children?.map((child) => child.key)).toEqual([
      "/supplier",
      "/supplier/audit",
      "/supplier/category",
    ]);
  });

  it("matches the audit route to the supplier group", () => {
    expect(matchMenuKey("/zh-CN/supplier/audit")).toBe("/supplier/audit");
    expect(getParentGroupKey("/zh-CN/supplier/audit")).toBe("group-supplier");
  });

  it("matches the Agent workbench route", () => {
    expect(matchMenuKey("/zh-CN/platform-agent")).toBe("/platform-agent");
  });

  it("every navigable menu key points at a page component", () => {
    const missing = collectRouteKeys(appMenuItems).filter((key) => {
      const rel = key.replace(/^\//, "");
      return (
        !existsSync(join(LOCALE_ROOT, "(app)", rel, "page.tsx")) &&
        !existsSync(join(LOCALE_ROOT, "(shop)", rel, "page.tsx"))
      );
    });

    // 菜单（含本身是页面的分组键，如 /finance）指向不存在的页面 = 死链接。
    expect(missing).toEqual([]);
  });

  it("every (app) page is reachable from a menu entry", () => {
    const menuKeys = collectPathKeys(appMenuItems);
    const missing = listPageRoutes(join(LOCALE_ROOT, "(app)")).filter((route) => {
      // 个人设置从右上角用户菜单进入，有意不占侧边栏。
      if (route.startsWith("/settings")) return false;
      // 设计系统对照页是内部契约页，按 URL 直达，不占业务菜单。
      if (route === "/design-system") return false;
      return !menuKeys.some(
        (key) => route === key || route.startsWith(`${key}/`)
      );
    });

    // 新增业务页面必须进菜单，否则侧边栏找不到入口。
    expect(missing).toEqual([]);
  });
});

describe("filterMenuItems", () => {
  it("hides entries whose menu permission is missing", () => {
    const filtered = filterMenuItems(appMenuItems, allow());
    const keys = collectKeys(filtered);

    expect(keys).not.toContain("/dashboard");
    expect(keys).not.toContain("/system/user");
    expect(keys).not.toContain("group-system");
  });

  it("keeps routes that have no catalog permission yet", () => {
    const filtered = filterMenuItems(appMenuItems, allow());
    const keys = collectKeys(filtered);

    expect(keys).toContain("/supplier");
    expect(keys).toContain("/ecommerce/members");
    expect(keys).toContain("/platform-agent");
    expect(keys).toContain("/inventory/batches");
  });

  it("keeps only the permitted children of a group", () => {
    const filtered = filterMenuItems(appMenuItems, allow("menu:product:list"));
    const product = filtered.find((item) => item.key === "group-product");

    expect(product?.children?.map((child) => child.key)).toEqual(["/product"]);
  });

  it("keeps a group that is also a page when only the group code is granted", () => {
    const filtered = filterMenuItems(appMenuItems, allow("menu:finance"));
    const finance = filtered.find((item) => item.key === "/finance");

    expect(finance).toBeDefined();
    expect(finance?.children).toBeUndefined();
  });

  it("drops groups whose children are all hidden", () => {
    const filtered = filterMenuItems(appMenuItems, allow("menu:dashboard"));
    const keys = collectKeys(filtered);

    expect(keys).toContain("/dashboard");
    expect(keys).not.toContain("group-tenant");
    expect(keys).not.toContain("group-warehouse");
  });
});

describe("nested menu groups", () => {
  it("expands the whole ancestor chain for a nested route", () => {
    expect(getExpandedGroupKeys("/zh-CN/ecommerce/live-rooms")).toEqual([
      "group-ecommerce",
      "group-ecommerce-live",
    ]);
  });

  it("returns nothing to expand for a top-level route", () => {
    expect(getExpandedGroupKeys("/zh-CN/dashboard")).toEqual([]);
  });

  it("keeps the parent group when a nested group is opened", () => {
    expect(getGroupChain("group-ecommerce-live")).toEqual([
      "group-ecommerce",
      "group-ecommerce-live",
    ]);
  });
});