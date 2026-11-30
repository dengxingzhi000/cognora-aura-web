import dayjs from "dayjs";

import type {
  InvAlertResponse,
  InvBatchPage,
  InvBatchResponse,
  InvBatchStatsResponse,
  InventoryPage,
  InventoryResponse,
  StockStatus,
} from "@/lib/api/contracts/inventory";
import type {
  BatchRow,
  BatchShelfState,
  BatchStats,
  InventoryItem,
  PageResult,
  StockAlert,
  StockLevel,
} from "../types";

const LEVEL_BY_STATUS: Record<StockStatus, StockLevel> = {
  NORMAL: "normal",
  LOW_STOCK: "low",
  OUT_OF_STOCK: "out",
};

const STATUS_BY_LEVEL: Record<StockLevel, StockStatus> = {
  normal: "NORMAL",
  low: "LOW_STOCK",
  out: "OUT_OF_STOCK",
};

const num = (value?: number | null): number => value ?? 0;

export const formatDateTime = (value?: string | null): string =>
  value ? dayjs(value).format("YYYY-MM-DD HH:mm") : "-";

export const toStockStatus = (level?: StockLevel): StockStatus | undefined =>
  level ? STATUS_BY_LEVEL[level] : undefined;

export const toInventoryItem = (dto: InventoryResponse): InventoryItem => ({
  id: dto.id ?? `${dto.skuId}-${dto.warehouseId}`,
  skuId: dto.skuId ?? "-",
  warehouseId: dto.warehouseId ?? "-",
  locationCode: dto.locationCode ?? undefined,
  totalStock: num(dto.totalStock),
  availableStock: num(dto.availableStock),
  lockedStock: num(dto.lockedStock),
  damagedStock: num(dto.damagedStock),
  safetyStock: num(dto.safetyStock),
  maxStock: dto.maxStock ?? undefined,
  averageCost: dto.averageCost ?? undefined,
  // Fall back to the local rule when the server leaves the derived field empty.
  status:
    (dto.stockStatus && LEVEL_BY_STATUS[dto.stockStatus]) ||
    (num(dto.availableStock) === 0
      ? "out"
      : num(dto.availableStock) <= num(dto.safetyStock)
        ? "low"
        : "normal"),
  lastInboundAt: dto.lastInboundAt ?? undefined,
  lastOutboundAt: dto.lastOutboundAt ?? undefined,
  updatedAt: formatDateTime(dto.updateTime ?? dto.createTime),
});

export const toInventoryPage = (
  page: InventoryPage | null | undefined
): PageResult<InventoryItem> => ({
  records: (page?.records ?? []).map(toInventoryItem),
  total: page?.total ?? 0,
  current: page?.current ?? 1,
  pageSize: page?.size ?? 0,
});

export const toStockAlerts = (items: InventoryItem[]): StockAlert[] =>
  items
    .filter((item): item is InventoryItem & { status: "low" | "out" } =>
      item.status !== "normal")
    .map((item) => ({
      id: item.id,
      skuId: item.skuId,
      warehouseId: item.warehouseId,
      locationCode: item.locationCode,
      currentStock: item.availableStock,
      threshold: item.safetyStock,
      status: item.status,
    }));

/** Same window the page labels as “临期”; must stay aligned with the KPI copy. */
export const NEAR_EXPIRY_DAYS = 30;

export const toShelfState = (
  daysToExpiry: number | null | undefined,
  availableQuantity: number | null | undefined
): BatchShelfState => {
  // A depleted batch is not actionable stock even if its expiry date has passed.
  if ((availableQuantity ?? 0) <= 0) return "depleted";
  if (daysToExpiry == null) return "normal";
  if (daysToExpiry < 0) return "expired";
  return daysToExpiry <= NEAR_EXPIRY_DAYS ? "nearExpiry" : "normal";
};

export const toBatchRow = (dto: InvBatchResponse): BatchRow => ({
  id: dto.id ?? "-",
  batchCode: dto.batchCode ?? "-",
  skuId: dto.skuId ?? "-",
  warehouseId: dto.warehouseId ?? "-",
  locationCode: dto.locationCode ?? undefined,
  productionDate: dto.productionDate ?? undefined,
  expiryDate: dto.expiryDate ?? undefined,
  shelfLifeDays: dto.shelfLifeDays ?? undefined,
  qualityStatus: dto.qualityStatus ?? undefined,
  status: dto.status ?? undefined,
  totalQuantity: num(dto.totalQuantity),
  availableQuantity: num(dto.availableQuantity),
  lockedQuantity: num(dto.lockedQuantity),
  damagedQuantity: num(dto.damagedQuantity),
  unitCost: num(dto.unitCost),
  daysToExpiry: dto.daysToExpiry ?? null,
  remainingValue: num(dto.remainingValue),
  shelfState: toShelfState(dto.daysToExpiry, dto.availableQuantity),
});

export const toBatchPage = (
  page: InvBatchPage | null | undefined
): PageResult<BatchRow> => ({
  records: (page?.records ?? []).map(toBatchRow),
  total: page?.total ?? 0,
  current: page?.current ?? 1,
  pageSize: page?.size ?? 0,
});

export const toBatchStats = (
  stats: InvBatchStatsResponse | null | undefined
): BatchStats => ({
  totalBatches: num(stats?.totalBatches),
  expiredBatches: num(stats?.expiredBatches),
  nearExpiryBatches: num(stats?.nearExpiryBatches),
  depletedBatches: num(stats?.depletedBatches),
  availableQuantity: num(stats?.availableQuantity),
  availableValue: num(stats?.availableValue),
  expiredQuantity: num(stats?.expiredQuantity),
  expiredValue: num(stats?.expiredValue),
});

export const toStockAlertsFromAlerts = (alerts: InvAlertResponse[]): StockAlert[] =>
  alerts.map((alert) => ({
    id: alert.id,
    skuId: alert.skuId ?? "-",
    warehouseId: alert.warehouseId ?? "-",
    currentStock: num(alert.currentStock),
    threshold: num(alert.thresholdValue ?? alert.safetyStock),
    status: alert.alertType === 2 ? "out" : "low",
    alertType: alert.alertType ?? undefined,
    createdAt: formatDateTime(alert.createTime),
  }));
