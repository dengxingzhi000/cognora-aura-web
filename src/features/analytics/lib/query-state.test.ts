import dayjs from "dayjs";
import { describe, expect, it } from "vitest";

import type { DatasetFieldDefinition } from "../types";
import {
  buildTimeRangeFilter,
  detectTimeField,
  parseAnalyticsQuery,
  resolveTimeRangeSelection,
  sanitizeFilters,
  serializeAnalyticsQuery,
  validateFilters,
  validateOrderBy,
} from "./query-state";

function field(
  overrides: Partial<DatasetFieldDefinition> & {
    fieldCode: string;
    dataType: string;
  },
): DatasetFieldDefinition {
  return {
    id: overrides.fieldCode,
    datasetId: "dataset-1",
    fieldName: overrides.fieldCode,
    fieldType: "DIMENSION",
    ...overrides,
  };
}

const FIELDS: DatasetFieldDefinition[] = [
  field({ fieldCode: "order_date", fieldName: "下单日期", dataType: "DATE" }),
  field({ fieldCode: "status", fieldName: "订单状态", dataType: "VARCHAR" }),
  field({
    fieldCode: "gmv",
    fieldName: "成交额",
    fieldType: "METRIC",
    dataType: "DECIMAL",
  }),
];

describe("query state serialization", () => {
  it("round-trips dataset, fields, filters, order and limit", () => {
    const state = {
      datasetCode: "sales_daily",
      dimensions: ["order_date"],
      metrics: ["gmv"],
      filters: [
        { field: "status", operator: "IN" as const, values: ["PAID", "SHIPPED"] },
        { field: "order_date", operator: "BETWEEN" as const, values: ["2026-12-01", "2026-12-11"] },
      ],
      orderBy: [{ field: "gmv", direction: "DESC" as const }],
      limit: 500,
    };

    expect(parseAnalyticsQuery(serializeAnalyticsQuery(state))).toEqual(state);
    expect(parseAnalyticsQuery(`?${serializeAnalyticsQuery(state)}`)).toEqual(state);
  });

  it("returns null for a missing or malformed payload", () => {
    expect(parseAnalyticsQuery("")).toBeNull();
    expect(parseAnalyticsQuery("?q=not-json")).toBeNull();
    expect(parseAnalyticsQuery(`?q=${encodeURIComponent("{}")}`)).toBeNull();
  });

  it("drops unknown operators and clamps the limit", () => {
    const payload = {
      d: "sales_daily",
      dim: ["order_date"],
      m: [],
      f: [
        { field: "status", operator: "DROP TABLE", values: ["PAID"] },
        { field: "status", operator: "EQ", values: ["PAID", "  "] },
      ],
      o: [{ field: "gmv", direction: "SIDEWAYS" }],
      l: 999999,
    };
    const parsed = parseAnalyticsQuery(`?q=${encodeURIComponent(JSON.stringify(payload))}`);

    expect(parsed?.filters).toEqual([
      { field: "status", operator: "EQ", values: ["PAID"] },
    ]);
    expect(parsed?.orderBy).toEqual([{ field: "gmv", direction: "ASC" }]);
    expect(parsed?.limit).toBe(10000);
  });
});

describe("time range helpers", () => {
  const now = dayjs("2026-12-11T10:00:00");

  it("prefers an explicit date column over a name hint", () => {
    const fields = [
      field({ fieldCode: "create_time", fieldName: "创建时间", dataType: "VARCHAR" }),
      field({ fieldCode: "stat_date", fieldName: "统计日期", dataType: "DATE" }),
    ];
    expect(detectTimeField(fields)?.fieldCode).toBe("stat_date");
  });

  it("builds a date-only range without a time component", () => {
    expect(buildTimeRangeFilter(FIELDS[0], "LAST_7_DAYS", now)).toEqual({
      field: "order_date",
      operator: "BETWEEN",
      values: ["2026-12-05", "2026-12-11"],
    });
  });

  it("resolves a matching preset and marks a manual range as custom", () => {
    const applied = [buildTimeRangeFilter(FIELDS[0], "LAST_30_DAYS", now)];
    expect(resolveTimeRangeSelection(applied, FIELDS[0], now)).toBe("LAST_30_DAYS");

    const manual = [
      { field: "order_date", operator: "BETWEEN" as const, values: ["2026-01-01", "2026-01-31"] },
    ];
    expect(resolveTimeRangeSelection(manual, FIELDS[0], now)).toBe("CUSTOM");
    expect(resolveTimeRangeSelection([], FIELDS[0], now)).toBe("ALL");
  });
});

describe("filter validation", () => {
  it("requires values for value-bearing operators", () => {
    expect(
      validateFilters([{ field: "status", operator: "EQ", values: [] }], FIELDS),
    ).toContain("需要一个筛选值");

    expect(
      validateFilters(
        [{ field: "order_date", operator: "BETWEEN", values: ["2026-12-01"] }],
        FIELDS,
      ),
    ).toContain("需要两个值");

    expect(
      validateFilters([{ field: "status", operator: "IN", values: [] }], FIELDS),
    ).toContain("至少需要一个筛选值");
  });

  it("rejects operators that do not fit the column type", () => {
    expect(
      validateFilters(
        [{ field: "order_date", operator: "LIKE", values: ["2026%"] }],
        FIELDS,
      ),
    ).toContain("不支持");
  });

  it("accepts null checks without values and trims inputs", () => {
    expect(
      validateFilters([{ field: "status", operator: "IS_NULL", values: [] }], FIELDS),
    ).toBeNull();
    expect(
      sanitizeFilters([
        { field: "status", operator: "EQ", values: ["  PAID  "] },
        { field: "status", operator: "IN", values: [" A ", "  ", "B"] },
      ]),
    ).toEqual([
      { field: "status", operator: "EQ", values: ["PAID"] },
      { field: "status", operator: "IN", values: ["A", "B"] },
    ]);
  });
});

describe("order by validation", () => {
  it("only allows fields present in the result", () => {
    expect(
      validateOrderBy([{ field: "gmv", direction: "DESC" }], ["order_date", "gmv"]),
    ).toBeNull();
    expect(
      validateOrderBy([{ field: "status", direction: "ASC" }], ["order_date", "gmv"]),
    ).toContain("排序字段不在当前查询结果中");
  });
});
