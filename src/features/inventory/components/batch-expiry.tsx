"use client";

import { useState } from "react";
import { AlertTriangle, Clock3, PackageX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  TableEmpty,
  TableLoading,
  TablePanel,
  TablePagination,
  TableToolbar,
  TableToolbarEnd,
} from "@/components/ui/table-shell";
import { useBatchStats, useBatches } from "../hooks";
import { makeNameResolver, useSkuCatalog, useWarehouseCatalog } from "../lib/catalog";
import { NEAR_EXPIRY_DAYS } from "../lib/mappers";
import type { BatchRow } from "../types";

const ALL = "__all__";
const PAGE_SIZE = 20;

/** 效期视图：把后端的 withinDays 口径做成一线最常用的几个预设。 */
const EXPIRY_VIEWS = [
  { value: "ALL", label: "全部批次" },
  { value: "30", label: "30 天内到期" },
  { value: "60", label: "60 天内到期" },
  { value: "EXPIRED", label: "仅已过期" },
] as const;

const SHELF_STATE_META: Record<
  BatchRow["shelfState"],
  { label: string; variant: "success" | "warning" | "secondary" | "destructive" }
> = {
  normal: { label: "正常", variant: "success" },
  nearExpiry: { label: "临期", variant: "warning" },
  expired: { label: "已过期", variant: "destructive" },
  depleted: { label: "已耗尽", variant: "secondary" },
};

const QUALITY_LABELS: Record<number, string> = {
  1: "合格",
  2: "待检",
  3: "不合格",
  4: "隔离",
};

const fmtDate = (value?: string) => (value ? value.slice(0, 10) : "-");

const fmtMoney = (value: number) =>
  value.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function BatchExpiry() {
  const [current, setCurrent] = useState(1);
  const [view, setView] = useState<(typeof EXPIRY_VIEWS)[number]["value"]>("ALL");
  const [warehouseId, setWarehouseId] = useState("");
  const [batchCode, setBatchCode] = useState("");
  const [applied, setApplied] = useState({ warehouseId: "", batchCode: "" });

  const skuCatalog = useSkuCatalog();
  const warehouseCatalog = useWarehouseCatalog();
  const names = makeNameResolver(skuCatalog.data, warehouseCatalog.data);

  const queryParams = {
    current,
    pageSize: PAGE_SIZE,
    warehouseId: applied.warehouseId.trim() || undefined,
    batchCode: applied.batchCode.trim() || undefined,
    withinDays: view === "30" ? 30 : view === "60" ? 60 : view === "EXPIRED" ? 0 : undefined,
    hasAvailable: view === "EXPIRED" ? false : true,
  };

  const { data, isLoading } = useBatches(queryParams);
  const stats = useBatchStats(queryParams);

  const rows = data?.records ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const summary = stats.data;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="库存运营"
        title="批次效期"
        description="按效期盘点批次：临期预警、过期处置与剩余金额，出库按 FEFO 先到期先出"
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="gap-2 py-3">
          <CardHeader className="px-4">
            <CardTitle className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-normal">
              <Clock3 className="size-3.5" />
              临期批次（{NEAR_EXPIRY_DAYS} 天内）
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <div className="text-2xl font-semibold tabular-nums">
              {summary?.nearExpiryBatches ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card className="gap-2 py-3">
          <CardHeader className="px-4">
            <CardTitle className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-normal">
              <AlertTriangle className="size-3.5" />
              已过期批次
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <div className="text-2xl font-semibold tabular-nums">
              {summary?.expiredBatches ?? 0}
            </div>
            <div className="text-muted-foreground mt-0.5 text-[10px]">
              占用 {summary?.expiredQuantity ?? 0} 件 · ¥
              {fmtMoney(summary?.expiredValue ?? 0)}
            </div>
          </CardContent>
        </Card>

        <Card className="gap-2 py-3">
          <CardHeader className="px-4">
            <CardTitle className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-normal">
              <PackageX className="size-3.5" />
              已耗尽批次
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <div className="text-2xl font-semibold tabular-nums">
              {summary?.depletedBatches ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card className="gap-2 py-3">
          <CardHeader className="px-4">
            <CardTitle className="text-muted-foreground text-[11px] font-normal">
              可用批次金额
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <div className="text-2xl font-semibold tabular-nums">
              ¥{fmtMoney(summary?.availableValue ?? 0)}
            </div>
            <div className="text-muted-foreground mt-0.5 text-[10px]">
              共 {summary?.availableQuantity ?? 0} 件可用
            </div>
          </CardContent>
        </Card>
      </div>

      <TablePanel>
        <TableToolbar>
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setApplied({ warehouseId, batchCode });
              setCurrent(1);
            }}
          >
            <Input
              value={batchCode}
              onChange={(event) => setBatchCode(event.target.value)}
              placeholder="按批次号模糊搜索"
              className="h-8 w-52 text-xs"
            />
            <Input
              value={warehouseId}
              onChange={(event) => setWarehouseId(event.target.value)}
              placeholder="按仓库 ID 过滤"
              className="h-8 w-48 text-xs"
            />
            <Button type="submit" variant="outline" size="sm" className="h-8 text-xs">
              查询
            </Button>
          </form>

          <TableToolbarEnd>
            <Select
              value={view}
              onValueChange={(value) => {
                setView(value as (typeof EXPIRY_VIEWS)[number]["value"]);
                setCurrent(1);
              }}
            >
              <SelectTrigger size="sm" className="w-40 text-xs">
                <span className="text-muted-foreground">效期</span>
                <SelectValue placeholder="全部" />
              </SelectTrigger>
              <SelectContent>
                {EXPIRY_VIEWS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-muted-foreground text-[11px]">
              共 {total} 个批次
            </span>
          </TableToolbarEnd>
        </TableToolbar>

        {isLoading ? (
          <TableLoading />
        ) : rows.length === 0 ? (
          <TableEmpty>该条件下没有批次记录</TableEmpty>
        ) : (
          <Table containerClassName="max-h-[calc(100vh-460px)] overflow-y-auto">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[200px]">批次 / SKU</TableHead>
                <TableHead>仓库</TableHead>
                <TableHead>生产日期</TableHead>
                <TableHead>到期日期</TableHead>
                <TableHead className="text-center">剩余效期</TableHead>
                <TableHead className="text-center">质量</TableHead>
                <TableHead numeric>可用</TableHead>
                <TableHead numeric>单价</TableHead>
                <TableHead numeric>剩余金额</TableHead>
                <TableHead className="text-center">状态</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const meta = SHELF_STATE_META[row.shelfState];
                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="font-mono text-[11px] font-semibold">
                        {row.batchCode}
                      </div>
                      <div className="text-muted-foreground mt-0.5 text-[10px]">
                        {names.skuLabel(row.skuId)}
                      </div>
                    </TableCell>
                    <TableCell className="text-[11px]">
                      {names.warehouseLabel(row.warehouseId)}
                      {row.locationCode && (
                        <div className="text-muted-foreground font-mono text-[10px]">
                          {row.locationCode}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-[11px]">
                      {fmtDate(row.productionDate)}
                    </TableCell>
                    <TableCell className="text-[11px]">
                      {fmtDate(row.expiryDate)}
                    </TableCell>
                    <TableCell className="text-center text-[11px] tabular-nums">
                      {row.daysToExpiry == null ? (
                        <span className="text-muted-foreground">无有效期</span>
                      ) : row.daysToExpiry < 0 ? (
                        <span className="text-[var(--color-error)]">
                          已过期 {Math.abs(row.daysToExpiry)} 天
                        </span>
                      ) : (
                        <span
                          className={
                            row.daysToExpiry <= NEAR_EXPIRY_DAYS
                              ? "text-[var(--color-warning)]"
                              : ""
                          }
                        >
                          {row.daysToExpiry} 天
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center text-[11px]">
                      {row.qualityStatus != null
                        ? (QUALITY_LABELS[row.qualityStatus] ?? row.qualityStatus)
                        : "-"}
                    </TableCell>
                    <TableCell numeric>{row.availableQuantity}</TableCell>
                    <TableCell numeric>¥{fmtMoney(row.unitCost)}</TableCell>
                    <TableCell numeric>¥{fmtMoney(row.remainingValue)}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        <TablePagination
          page={current}
          pageSize={PAGE_SIZE}
          total={total}
          pageCount={pageCount}
          onPageChange={setCurrent}
        />
      </TablePanel>

      <div className="text-muted-foreground text-[11px]">
        “临期”按到期日在 {NEAR_EXPIRY_DAYS} 天内判定，与服务端汇总口径一致；
        出库时 FEFO 会优先扣减最早到期的合格批次，过期批次不会被分配。
      </div>
    </div>
  );
}
