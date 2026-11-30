import { describe, expect, it } from "vitest";

import { makeNameResolver, matchSkuIds, type SkuMeta } from "./catalog";

const skus = new Map<string, SkuMeta>([
  [
    "sku-1",
    { skuCode: "SKU-001-128", skuName: "iPhone 15 Pro 128G", barcode: "6901234567890" },
  ],
  ["sku-2", { skuCode: "SKU-002-256", skuName: "iPhone 15 Pro 256G" }],
  ["sku-3", { skuCode: "ACME-9", skuName: "数据线" }],
]);

const warehouses = new Map([
  ["wh-1", { warehouseCode: "WH-SH-01", warehouseName: "上海仓" }],
  ["wh-2", { warehouseCode: "WH-BJ-02", warehouseName: "北京仓" }],
]);

describe("sku keyword matching", () => {
  it("matches on sku code, name and barcode", () => {
    expect(matchSkuIds(skus, "SKU-001")).toEqual(["sku-1"]);
    expect(matchSkuIds(skus, "256G")).toEqual(["sku-2"]);
    expect(matchSkuIds(skus, "6901234567890")).toEqual(["sku-1"]);
  });

  it("is case-insensitive and trims the term", () => {
    expect(matchSkuIds(skus, "  iphone  ")).toEqual(["sku-1", "sku-2"]);
    expect(matchSkuIds(skus, "acme")).toEqual(["sku-3"]);
  });

  it("returns an empty list when nothing matches", () => {
    // 空结果必须与“无关键字”区分开：前者应展示无匹配，后者才返回全部
    expect(matchSkuIds(skus, "不存在的商品")).toEqual([]);
  });

  it("returns nothing for a blank term or a missing catalog", () => {
    expect(matchSkuIds(skus, "   ")).toEqual([]);
    expect(matchSkuIds(undefined, "SKU")).toEqual([]);
  });
});

describe("name resolver", () => {
  const names = makeNameResolver(skus, warehouses);

  it("renders code and name when the catalog is loaded", () => {
    expect(names.skuLabel("sku-1")).toBe("SKU-001-128 · iPhone 15 Pro 128G");
    expect(names.skuCode("sku-1")).toBe("SKU-001-128");
    expect(names.warehouseLabel("wh-1")).toBe("WH-SH-01 · 上海仓");
    expect(names.warehouseCode("wh-2")).toBe("WH-BJ-02");
  });

  it("falls back to the raw id when the catalog has no entry", () => {
    // 目录未加载或 SKU 已删除时，宁可显示 UUID 也不能显示空白
    expect(names.skuLabel("sku-unknown")).toBe("sku-unknown");
    expect(names.warehouseLabel("wh-unknown")).toBe("wh-unknown");
  });

  it("returns a dash for missing ids", () => {
    expect(names.skuLabel(null)).toBe("-");
    expect(names.warehouseLabel(undefined)).toBe("-");
  });

  it("degrades to raw ids before the catalog resolves", () => {
    const empty = makeNameResolver(undefined, undefined);
    expect(empty.skuLabel("sku-1")).toBe("sku-1");
    expect(empty.warehouseCode("wh-1")).toBe("wh-1");
  });
});
