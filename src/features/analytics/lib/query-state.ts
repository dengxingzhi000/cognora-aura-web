import dayjs, { type Dayjs } from "dayjs";

import type {
  DatasetFieldDefinition,
  DatasetQueryFilter,
  DatasetQueryOrderBy,
} from "../types";

export type FilterOperator = DatasetQueryFilter["operator"];

export type TimeRangePreset = "LAST_7_DAYS" | "LAST_30_DAYS" | "THIS_MONTH";
export type TimeRangeSelection = TimeRangePreset | "ALL" | "CUSTOM";

export interface AnalyticsQueryState {
  datasetCode: string;
  dimensions: string[];
  metrics: string[];
  filters: DatasetQueryFilter[];
  orderBy: DatasetQueryOrderBy[];
  limit: number;
}

const QUERY_PARAM = "q";
const DEFAULT_LIMIT = 1000;
const MAX_LIMIT = 10000;

const OPERATORS: FilterOperator[] = [
  "EQ",
  "NE",
  "GT",
  "GTE",
  "LT",
  "LTE",
  "IN",
  "NOT_IN",
  "BETWEEN",
  "LIKE",
  "NOT_LIKE",
  "IS_NULL",
  "IS_NOT_NULL",
];
const OPERATOR_SET = new Set<string>(OPERATORS);
const NUMERIC_TYPES = new Set(["INT", "BIGINT", "DECIMAL", "DOUBLE"]);
const TIME_TYPES = new Set(["DATE", "TIMESTAMPTZ"]);
const TIME_HINTS = /(^|_)(date|time|day|month|year)(_|$)|日期|时间|月份|年份/i;

export const TIME_RANGE_LABELS: Record<TimeRangeSelection, string> = {
  ALL: "不限",
  LAST_7_DAYS: "近 7 天",
  LAST_30_DAYS: "近 30 天",
  THIS_MONTH: "本月",
  CUSTOM: "自定义",
};

export const TIME_RANGE_PRESETS: TimeRangePreset[] = [
  "LAST_7_DAYS",
  "LAST_30_DAYS",
  "THIS_MONTH",
];

/**
 * 查询条件只存一个压缩过的 JSON 参数，避免七零八落的数组参数让分享链接
 * 难以阅读和演进；字段仍然保持前端的 camelCase 结构。
 */
export function serializeAnalyticsQuery(state: AnalyticsQueryState): string {
  const params = new URLSearchParams();
  params.set(
    QUERY_PARAM,
    JSON.stringify({
      d: state.datasetCode,
      dim: state.dimensions,
      m: state.metrics,
      f: state.filters,
      o: state.orderBy,
      l: state.limit,
    }),
  );
  return params.toString();
}

export function parseAnalyticsQuery(search: string): AnalyticsQueryState | null {
  if (!search) return null;
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  const raw = params.get(QUERY_PARAM);
  if (!raw) return null;

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!payload || typeof payload.d !== "string" || !payload.d.trim()) {
    return null;
  }

  return {
    datasetCode: payload.d,
    dimensions: stringArray(payload.dim),
    metrics: stringArray(payload.m),
    filters: filterArray(payload.f),
    orderBy: orderArray(payload.o),
    limit: clampLimit(payload.l),
  };
}

export function filterOperators(dataType?: string): FilterOperator[] {
  const type = (dataType ?? "").toUpperCase();
  if (NUMERIC_TYPES.has(type)) {
    return [
      "EQ",
      "NE",
      "GT",
      "GTE",
      "LT",
      "LTE",
      "BETWEEN",
      "IN",
      "NOT_IN",
      "IS_NULL",
      "IS_NOT_NULL",
    ];
  }
  if (TIME_TYPES.has(type)) {
    return ["EQ", "GT", "GTE", "LT", "LTE", "BETWEEN", "IS_NULL", "IS_NOT_NULL"];
  }
  return [
    "EQ",
    "NE",
    "LIKE",
    "NOT_LIKE",
    "BETWEEN",
    "IN",
    "NOT_IN",
    "IS_NULL",
    "IS_NOT_NULL",
  ];
}

export function defaultFilterOperator(): FilterOperator {
  return "EQ";
}

export function filterValueArity(operator: FilterOperator): 0 | 1 | 2 {
  if (operator === "IS_NULL" || operator === "IS_NOT_NULL") return 0;
  if (operator === "BETWEEN") return 2;
  return 1;
}

export function isMultiValueOperator(operator: FilterOperator): boolean {
  return operator === "IN" || operator === "NOT_IN";
}

export function validateFilters(
  filters: DatasetQueryFilter[],
  fields: DatasetFieldDefinition[],
): string | null {
  const byCode = new Map(fields.map((field) => [field.fieldCode, field]));
  for (const [index, filter] of filters.entries()) {
    const position = index + 1;
    const field = byCode.get(filter.field);
    if (!field) {
      return `第 ${position} 个筛选条件的字段不存在：${filter.field}`;
    }
    if (!filterOperators(field.dataType).includes(filter.operator)) {
      return `字段「${field.fieldName}」不支持该筛选操作符`;
    }
    const arity = filterValueArity(filter.operator);
    const values = filter.values.map((value) => value.trim()).filter(Boolean);
    if (arity === 0) continue;
    if (arity === 2) {
      if (values.length !== 2) {
        return `字段「${field.fieldName}」的区间筛选需要两个值`;
      }
      continue;
    }
    if (isMultiValueOperator(filter.operator)) {
      if (values.length === 0) {
        return `字段「${field.fieldName}」至少需要一个筛选值`;
      }
      continue;
    }
    if (values.length !== 1) {
      return `字段「${field.fieldName}」需要一个筛选值`;
    }
  }
  return null;
}

export function sanitizeFilters(
  filters: DatasetQueryFilter[],
): DatasetQueryFilter[] {
  return filters.map((filter) => ({
    ...filter,
    values: filter.values
      .map((value) => value.trim())
      .filter((value) => value.length > 0),
  }));
}

export function validateOrderBy(
  orderBy: DatasetQueryOrderBy[],
  allowedCodes: string[],
): string | null {
  const allowed = new Set(allowedCodes);
  for (const order of orderBy) {
    if (!allowed.has(order.field)) {
      return `排序字段不在当前查询结果中：${order.field}`;
    }
  }
  return null;
}

export function detectTimeField(
  fields: DatasetFieldDefinition[],
): DatasetFieldDefinition | undefined {
  const candidates = fields.filter(
    (field) => !field.isHidden && field.fieldType !== "METRIC",
  );
  return (
    candidates.find((field) =>
      TIME_TYPES.has((field.dataType ?? "").toUpperCase()),
    ) ??
    candidates.find((field) =>
      TIME_HINTS.test(`${field.fieldCode} ${field.fieldName}`),
    )
  );
}

export function buildTimeRangeFilter(
  field: DatasetFieldDefinition,
  preset: TimeRangePreset,
  now: Dayjs = dayjs(),
): DatasetQueryFilter {
  // DATE 与以字符串存的日期列都按天比较；TIMESTAMPTZ 才带上时分秒。
  const dateOnly = (field.dataType ?? "").toUpperCase() !== "TIMESTAMPTZ";
  const format = dateOnly ? "YYYY-MM-DD" : "YYYY-MM-DD HH:mm:ss";
  const end = now.endOf("day");
  let start: Dayjs;
  switch (preset) {
    case "LAST_7_DAYS":
      start = now.subtract(6, "day").startOf("day");
      break;
    case "LAST_30_DAYS":
      start = now.subtract(29, "day").startOf("day");
      break;
    case "THIS_MONTH":
    default:
      start = now.startOf("month");
      break;
  }
  return {
    field: field.fieldCode,
    operator: "BETWEEN",
    values: [start.format(format), end.format(format)],
  };
}

export function resolveTimeRangeSelection(
  filters: DatasetQueryFilter[],
  field?: DatasetFieldDefinition,
  now: Dayjs = dayjs(),
): TimeRangeSelection {
  if (!field) return "ALL";
  const current = filters.find(
    (filter) => filter.field === field.fieldCode && filter.operator === "BETWEEN",
  );
  if (!current) return "ALL";

  for (const preset of TIME_RANGE_PRESETS) {
    const expected = buildTimeRangeFilter(field, preset, now);
    if (sameValues(expected.values, current.values)) {
      return preset;
    }
  }
  return "CUSTOM";
}

function sameValues(left: string[], right: string[]): boolean {
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is string => typeof item === "string" && item.trim().length > 0,
  );
}

function filterArray(value: unknown): DatasetQueryFilter[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    if (typeof record.field !== "string" || !record.field.trim()) return [];
    if (typeof record.operator !== "string" || !OPERATOR_SET.has(record.operator)) {
      return [];
    }
    return [
      {
        field: record.field,
        operator: record.operator as FilterOperator,
        values: stringArray(record.values),
      },
    ];
  });
}

function orderArray(value: unknown): DatasetQueryOrderBy[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    if (typeof record.field !== "string" || !record.field.trim()) return [];
    const direction = record.direction === "DESC" ? "DESC" : "ASC";
    return [{ field: record.field, direction }];
  });
}

function clampLimit(value: unknown): number {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return DEFAULT_LIMIT;
  return Math.min(MAX_LIMIT, Math.max(1, Math.trunc(numeric)));
}
