"use client";

import { useQuery } from "@tanstack/react-query";

import { productApiService } from "@/lib/api/services/product";
import { warehouseApiService } from "@/lib/api/services/warehouse";

/**
 * SKU / 仓库名称解析。
 *
 * 库存服务只存 `sku_id` / `warehouse_id`（UUID），名称在 scm-product 与
 * scm-warehouse 各自的库里。仓库约定禁止跨库 JOIN，`ProductDubboService`
 * 与 `WarehouseDubboService` 又只接受 Long 且没有实现类，因此这里沿用时前端
 * 现有的做法：拉取目录（一次大分页），在内存里按 id 关联。
 *
 * 目录规模远小于库存行数，且被多个库存页面共享，所以用长 staleTime 缓存，
 * 避免每次翻页都重新拉取。
 */

const CATALOG_PAGE_SIZE = 1000;
const CATALOG_STALE_MS = 5 * 60 * 1000;

export interface SkuMeta {
  skuCode: string;
  skuName: string;
  barcode?: string;
}

export interface WarehouseMeta {
  warehouseCode: string;
  warehouseName: string;
}

export function useSkuCatalog() {
  return useQuery({
    queryKey: ["catalog", "sku"],
    queryFn: async () => {
      const page = await productApiService.sku.list({
        page: 1,
        size: CATALOG_PAGE_SIZE,
      });
      const map = new Map<string, SkuMeta>();
      for (const sku of page?.records ?? []) {
        if (!sku?.id) continue;
        map.set(sku.id, {
          skuCode: sku.skuCode ?? "",
          skuName: sku.skuName ?? "",
          barcode: sku.barcode ?? undefined,
        });
      }
      return map;
    },
    staleTime: CATALOG_STALE_MS,
  });
}

export function useWarehouseCatalog() {
  return useQuery({
    queryKey: ["catalog", "warehouse"],
    queryFn: async () => {
      const list = await warehouseApiService.listWarehouses();
      const map = new Map<string, WarehouseMeta>();
      for (const row of list ?? []) {
        if (!row?.id) continue;
        map.set(row.id, {
          warehouseCode: row.warehouseCode ?? "",
          warehouseName: row.warehouseName ?? "",
        });
      }
      return map;
    },
    staleTime: CATALOG_STALE_MS,
  });
}

/**
 * 预占/流水列表里只回 UUID，页面需要展示可读名称。
 * 返回一个纯函数，便于在同一页面复用且不影响 hook 顺序。
 */
export function makeNameResolver(
  skus: Map<string, SkuMeta> | undefined,
  warehouses: Map<string, WarehouseMeta> | undefined
) {
  return {
    skuLabel: (skuId?: string | null): string => {
      if (!skuId) return "-";
      const meta = skus?.get(skuId);
      if (!meta) return skuId;
      const code = meta.skuCode || skuId;
      return meta.skuName ? `${code} · ${meta.skuName}` : code;
    },
    skuCode: (skuId?: string | null): string =>
      (skuId ? skus?.get(skuId)?.skuCode : undefined) ?? skuId ?? "-",
    warehouseLabel: (warehouseId?: string | null): string => {
      if (!warehouseId) return "-";
      const meta = warehouses?.get(warehouseId);
      if (!meta) return warehouseId;
      const code = meta.warehouseCode || warehouseId;
      return meta.warehouseName ? `${code} · ${meta.warehouseName}` : code;
    },
    warehouseCode: (warehouseId?: string | null): string =>
      (warehouseId ? warehouses?.get(warehouseId)?.warehouseCode : undefined) ??
      warehouseId ??
      "-",
  };
}

/**
 * 关键字 → 匹配的 SKU id 列表。
 *
 * 库存查询接口只接受精确的 `skuIds`，没有 name/barcode 关键字入参，
 * 所以关键字必须先在目录侧解析成 id 集合再下推；解析不到时返回空数组，
 * 调用方据此展示“无匹配”而不是退化成“返回全部”。
 */
export function matchSkuIds(
  skus: Map<string, SkuMeta> | undefined,
  keyword: string
): string[] {
  const term = keyword.trim().toLowerCase();
  if (!term || !skus) return [];
  const matched: string[] = [];
  for (const [id, meta] of skus) {
    const haystack = [meta.skuCode, meta.skuName, meta.barcode, id]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (haystack.includes(term)) {
      matched.push(id);
    }
  }
  return matched;
}
