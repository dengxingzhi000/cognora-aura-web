import { describe, expect, it } from "vitest";

import type { InvBatchResponse } from "@/lib/api/contracts/inventory";
import {
  NEAR_EXPIRY_DAYS,
  toBatchPage,
  toBatchRow,
  toBatchStats,
  toShelfState,
} from "./mappers";

const batch: InvBatchResponse = {
  id: "batch-1",
  batchCode: "B-2026-001",
  skuId: "sku-1",
  warehouseId: "wh-1",
  productionDate: "2026-01-01",
  expiryDate: "2026-12-31",
  qualityStatus: 1,
  status: 1,
  totalQuantity: 100,
  availableQuantity: 60,
  lockedQuantity: 30,
  damagedQuantity: 10,
  unitCost: 12.5,
  daysToExpiry: 51,
  remainingValue: 750,
};

describe("batch shelf state", () => {
  it("derives expired / near-expiry / normal from daysToExpiry", () => {
    expect(toShelfState(-1, 5)).toBe("expired");
    expect(toShelfState(0, 5)).toBe("nearExpiry");
    expect(toShelfState(NEAR_EXPIRY_DAYS, 5)).toBe("nearExpiry");
    expect(toShelfState(NEAR_EXPIRY_DAYS + 1, 5)).toBe("normal");
  });

  it("treats a batch with no available quantity as depleted regardless of expiry", () => {
    // 已耗尽的过期批次不应再计入“待处置的过期库存”
    expect(toShelfState(-10, 0)).toBe("depleted");
    expect(toShelfState(100, 0)).toBe("depleted");
  });

  it("treats a batch with no expiry date as normal", () => {
    expect(toShelfState(null, 5)).toBe("normal");
    expect(toShelfState(undefined, 5)).toBe("normal");
  });
});

describe("batch mappers", () => {
  it("maps quantities and keeps remaining value from the server", () => {
    const row = toBatchRow(batch);
    expect(row.availableQuantity).toBe(60);
    expect(row.lockedQuantity).toBe(30);
    expect(row.damagedQuantity).toBe(10);
    expect(row.remainingValue).toBe(750);
    expect(row.shelfState).toBe("normal");
  });

  it("falls back to zeros for missing numbers instead of NaN", () => {
    const row = toBatchRow({ id: "batch-2", batchCode: null, skuId: null });
    expect(row.availableQuantity).toBe(0);
    expect(row.unitCost).toBe(0);
    expect(row.remainingValue).toBe(0);
    expect(row.shelfState).toBe("depleted");
    expect(row.batchCode).toBe("-");
  });

  it("translates the batch page echo", () => {
    const page = { records: [batch], total: 4, size: 20, current: 1 };
    expect(toBatchPage(page)).toMatchObject({ total: 4, current: 1, pageSize: 20 });
    expect(toBatchPage(null).records).toEqual([]);
  });

  it("normalises the stats payload", () => {
    expect(
      toBatchStats({
        totalBatches: 9,
        expiredBatches: 2,
        nearExpiryBatches: 3,
        depletedBatches: 1,
        availableQuantity: 120,
        availableValue: 1500.5,
        expiredQuantity: 8,
        expiredValue: 99.9,
      })
    ).toEqual({
      totalBatches: 9,
      expiredBatches: 2,
      nearExpiryBatches: 3,
      depletedBatches: 1,
      availableQuantity: 120,
      availableValue: 1500.5,
      expiredQuantity: 8,
      expiredValue: 99.9,
    });
    // a failed stats call must not render NaN in the KPI cards
    expect(toBatchStats(null).totalBatches).toBe(0);
  });
});
