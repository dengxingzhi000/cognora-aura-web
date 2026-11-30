import type { MpPage } from "./page";

/** Derived server-side from `availableStock` vs `safetyStock`; never stored. */
export type StockStatus = "NORMAL" | "LOW_STOCK" | "OUT_OF_STOCK";

/** `adjustType`: only 1 (inbound) and 2 (outbound) stamp timestamps; 6/7 exist as codes only. */
export type AdjustType = 1 | 2 | 6 | 7;

export interface InventoryResponse {
  id?: string | null;
  skuId?: string | null;
  warehouseId?: string | null;
  totalStock?: number | null;
  availableStock?: number | null;
  lockedStock?: number | null;
  damagedStock?: number | null;
  safetyStock?: number | null;
  maxStock?: number | null;
  locationCode?: string | null;
  averageCost?: number | null;
  stockStatus?: StockStatus | null;
  version?: number | null;
  lastInboundAt?: string | null;
  lastOutboundAt?: string | null;
  createTime?: string | null;
  updateTime?: string | null;
  remark?: string | null;
}

/** `sortBy` takes snake_case column names, whitelisted to these three. */
export interface InventoryQueryRequest {
  skuIds?: string[];
  warehouseIds?: string[];
  locationCode?: string;
  stockStatus?: StockStatus;
  minAvailableStock?: number;
  maxAvailableStock?: number;
  onlyInStock?: boolean;
  page?: number;
  size?: number;
  sortBy?: "available_stock" | "total_stock" | "update_time";
  sortOrder?: "ASC" | "DESC";
}

export interface InventoryAdjustRequest {
  skuId: string;
  warehouseId: string;
  /** Signed: positive increases stock, negative decreases it. */
  quantity: number;
  adjustType: AdjustType;
  /** Doubles as the 24h idempotency key; omit it and retries are not protected. */
  referenceNo?: string;
  referenceId?: string;
  operatorId?: string;
  operatorName?: string;
  remark?: string;
}

export interface InventoryTransferRequest {
  skuId: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  quantity: number;
  transferNo?: string;
  operatorId?: string;
  operatorName?: string;
  remark?: string;
}

export interface InventoryReservationRequest {
  skuId: string;
  warehouseId: string;
  quantity: number;
  businessKey: string;
  /** Redis key TTL; defaults to 900s server-side. */
  timeoutSeconds?: number;
  operatorId?: string;
  operatorName?: string;
  remark?: string;
}

export interface InventoryStatsResponse {
  totalSkuCount?: number;
  totalWarehouseCount?: number;
  totalStockQuantity?: number;
  availableStockQuantity?: number;
  lockedStockQuantity?: number;
  damagedStockQuantity?: number;
  totalStockValue?: number;
  outOfStockCount?: number;
  lowStockCount?: number;
  normalStockCount?: number;
}

/** `com.cognora.platform.inventory.dto.InvAlertResponse`. */
export interface InvAlertResponse {
  id: string;
  skuId?: string | null;
  warehouseId?: string | null;
  /** 1-库存不足，2-库存为0，3-即将过期，4-损坏 */
  alertType?: number | null;
  alertTypeName?: string | null;
  currentStock?: number | null;
  safetyStock?: number | null;
  thresholdValue?: number | null;
  isResolved?: boolean | null;
  resolvedAt?: string | null;
  resolvedBy?: string | null;
  notified?: boolean | null;
  notifiedAt?: string | null;
  createTime?: string | null;
  updateTime?: string | null;
  remark?: string | null;
}

export interface InvAlertQueryRequest {
  skuId?: string;
  warehouseId?: string;
  alertType?: number;
  isResolved?: boolean;
  page: number;
  size: number;
}

export interface InvAlertStatsResponse {
  total: number;
  unresolved: number;
  resolved: number;
  lowStock: number;
  outOfStock: number;
}

export interface InvAlertScanResult {
  scannedInventories: number;
  created: number;
  updated: number;
  resolved: number;
}

export type InvAlertPage = MpPage<InvAlertResponse>;

export type InventoryPage = MpPage<InventoryResponse>;

/** `com.cognora.platform.inventory.dto.InvBatchResponse` — derived days/value included. */
export interface InvBatchResponse {
  id?: string | null;
  batchCode?: string | null;
  skuId?: string | null;
  warehouseId?: string | null;
  locationCode?: string | null;
  productionDate?: string | null;
  expiryDate?: string | null;
  shelfLifeDays?: number | null;
  /** 1-合格 2-待检 3-不合格 4-隔离 */
  qualityStatus?: number | null;
  /** 0-已耗尽 1-正常 2-临期 3-已过期 */
  status?: number | null;
  totalQuantity?: number | null;
  availableQuantity?: number | null;
  lockedQuantity?: number | null;
  damagedQuantity?: number | null;
  unitCost?: number | null;
  /** 距离效期天数：负数表示已过期，null 表示无有效期 */
  daysToExpiry?: number | null;
  remainingValue?: number | null;
  createTime?: string | null;
  updateTime?: string | null;
}

/** `com.cognora.platform.inventory.dto.InvBatchStatsResponse`. */
export interface InvBatchStatsResponse {
  totalBatches?: number | null;
  expiredBatches?: number | null;
  nearExpiryBatches?: number | null;
  depletedBatches?: number | null;
  availableQuantity?: number | null;
  availableValue?: number | null;
  expiredQuantity?: number | null;
  expiredValue?: number | null;
}

/** `com.cognora.platform.inventory.dto.InvBatchQueryRequest`. */
export interface InvBatchQueryRequest {
  skuId?: string;
  warehouseId?: string;
  batchCode?: string;
  qualityStatus?: number;
  status?: number;
  expiryFrom?: string;
  expiryTo?: string;
  /** 未指定 expiryTo 时表示“今天起 N 天内到期”。 */
  withinDays?: number;
  hasAvailable?: boolean;
  page?: number;
  size?: number;
}

export type InvBatchPage = MpPage<InvBatchResponse>;
