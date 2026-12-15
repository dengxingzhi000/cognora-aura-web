"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowRightLeft, PackagePlus, Search, SlidersHorizontal } from "lucide-react";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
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
  TableEmpty,
  TableLoading,
  TablePanel,
  TablePagination,
  TableToolbar,
  TableToolbarEnd,
} from "@/components/ui/table-shell";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useAdjustStock, useInitStock, useInventoryList, useTransferStock } from "../hooks";
import { previewAdjustment, previewTransfer } from "../lib/reservation";
import type { InventoryItem, StockLevel } from "../types";

const PAGE_SIZE = 20;
const ALL = "__all__";

const statusConfig: Record<
  StockLevel,
  { label: string; variant: "success" | "warning" | "secondary" }
> = {
  normal: { label: "正常", variant: "success" },
  low: { label: "偏低", variant: "warning" },
  out: { label: "缺货", variant: "secondary" },
};

const statusAccent: Record<StockLevel, string> = {
  normal: "var(--color-success)",
  low: "var(--color-warning)",
  out: "var(--color-border-strong)",
};

const statusBar: Record<StockLevel, string> = {
  normal: "bg-[var(--color-success)]",
  low: "bg-[var(--color-warning)]",
  out: "bg-muted-foreground",
};

const ADJUST_TYPE_LABELS: Record<number, string> = {
  1: "入库",
  2: "出库",
  6: "盘点调整",
  7: "调拨",
};

const adjustSchema = z.object({
  adjustType: z.enum(["1", "2", "6", "7"]),
  quantity: z.string().min(1, "请输入变动数量"),
  remark: z.string().optional(),
});

const transferSchema = z.object({
  toWarehouseId: z.string().min(1, "请输入目标仓库 ID"),
  quantity: z.string().min(1, "请输入调拨数量"),
  remark: z.string().optional(),
});

const initSchema = z.object({
  skuId: z.string().min(1, "请输入 SKU ID"),
  warehouseId: z.string().min(1, "请输入仓库 ID"),
  initialStock: z.string().min(1, "请输入初始库存"),
});

type AdjustFormValues = z.infer<typeof adjustSchema>;
type TransferFormValues = z.infer<typeof transferSchema>;
type InitFormValues = z.infer<typeof initSchema>;

const blankAdjust: AdjustFormValues = { adjustType: "6", quantity: "0", remark: "" };
const blankTransfer: TransferFormValues = { toWarehouseId: "", quantity: "", remark: "" };
const blankInit: InitFormValues = { skuId: "", warehouseId: "", initialStock: "0" };

export default function InventoryList() {
  const [current, setCurrent] = useState(1);
  const [skuIdDraft, setSkuIdDraft] = useState("");
  const [skuId, setSkuId] = useState("");
  const [status, setStatus] = useState<StockLevel>();
  const [adjustTarget, setAdjustTarget] = useState<InventoryItem | null>(null);
  const [transferTarget, setTransferTarget] = useState<InventoryItem | null>(null);
  const [initOpen, setInitOpen] = useState(false);

  const adjustForm = useForm<AdjustFormValues>({
    resolver: zodResolver(adjustSchema),
    defaultValues: blankAdjust,
    mode: "onBlur",
  });
  const transferForm = useForm<TransferFormValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: blankTransfer,
    mode: "onBlur",
  });
  const initForm = useForm<InitFormValues>({
    resolver: zodResolver(initSchema),
    defaultValues: blankInit,
    mode: "onBlur",
  });

  const adjustStock = useAdjustStock();
  const transferStock = useTransferStock();
  const initStock = useInitStock();

  const skuIds = skuId ? [skuId] : undefined;
  const { data, isLoading } = useInventoryList({
    current,
    pageSize: PAGE_SIZE,
    skuIds,
    status,
  });

  const adjustQuantity = Number(adjustForm.watch("quantity")) || 0;
  const adjustType = adjustForm.watch("adjustType");
  const transferQuantity = Number(transferForm.watch("quantity")) || 0;
  const adjustPreview = adjustTarget ? previewAdjustment(adjustTarget, adjustQuantity) : null;
  const transferPreview = transferTarget
    ? previewTransfer(transferTarget, transferQuantity)
    : null;

  const rows = data?.records ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const submitAdjust = adjustForm.handleSubmit(async (values) => {
    if (!adjustTarget) return;
    await adjustStock.mutateAsync({
      skuId: adjustTarget.skuId,
      warehouseId: adjustTarget.warehouseId,
      quantity: Number(values.quantity),
      adjustType: Number(values.adjustType) as 1 | 2 | 6 | 7,
      remark: values.remark,
    });
    setAdjustTarget(null);
  });

  const submitTransfer = transferForm.handleSubmit(async (values) => {
    if (!transferTarget) return;
    await transferStock.mutateAsync({
      skuId: transferTarget.skuId,
      fromWarehouseId: transferTarget.warehouseId,
      toWarehouseId: values.toWarehouseId.trim(),
      quantity: Number(values.quantity),
      remark: values.remark,
    });
    setTransferTarget(null);
  });

  const submitInit = initForm.handleSubmit(async (values) => {
    await initStock.mutateAsync({
      skuId: values.skuId.trim(),
      warehouseId: values.warehouseId.trim(),
      initialStock: Number(values.initialStock),
    });
    setInitOpen(false);
  });

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="库存运营"
        title="库存管理"
        description="查询 SKU 库存水位并执行入库、出库与盘点调整"
        actions={
          <Button
            variant="outline"
            onClick={() => {
              initForm.reset(blankInit);
              setInitOpen(true);
            }}
          >
            <PackagePlus />
            初始化库存
          </Button>
        }
      />

      <TablePanel>
        <TableToolbar>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setSkuId(skuIdDraft.trim());
              setCurrent(1);
            }}
            className="flex items-center gap-2"
          >
            {/* The query API filters by exact SKU id; there is no name or barcode keyword. */}
            <Input
              value={skuIdDraft}
              onChange={(event) => setSkuIdDraft(event.target.value)}
              placeholder="按 SKU ID 精确查询"
              className="h-8 w-64 text-xs"
            />
            <Button type="submit" variant="outline" size="icon" className="size-8" aria-label="查询">
              <Search />
            </Button>
          </form>

          <TableToolbarEnd>
            <Select
              value={status ?? ALL}
              onValueChange={(value) => {
                setStatus(value === ALL ? undefined : (value as StockLevel));
                setCurrent(1);
              }}
            >
              <SelectTrigger size="sm" className="w-32 text-xs" aria-label="库存状态筛选">
                <SelectValue placeholder="全部状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>全部状态</SelectItem>
                <SelectItem value="normal">正常</SelectItem>
                <SelectItem value="low">偏低</SelectItem>
                <SelectItem value="out">缺货</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-muted-foreground text-xs">共 {total} 条库存</span>
          </TableToolbarEnd>
        </TableToolbar>

        {isLoading ? (
          <TableLoading />
        ) : rows.length === 0 ? (
          <TableEmpty>暂无库存记录</TableEmpty>
        ) : (
          <Table containerClassName="max-h-[calc(100vh-320px)] overflow-y-auto">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[240px]">SKU</TableHead>
                <TableHead>库位</TableHead>
                <TableHead numeric>总库存</TableHead>
                <TableHead numeric>可用</TableHead>
                <TableHead numeric>锁定</TableHead>
                <TableHead numeric>安全库存</TableHead>
                <TableHead>水位</TableHead>
                <TableHead className="text-center">状态</TableHead>
                <TableHead>更新时间</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((item) => {
                const config = statusConfig[item.status];
                const percent =
                  item.safetyStock > 0
                    ? Math.round((item.availableStock / item.safetyStock) * 100)
                    : 100;

                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div
                        className="border-l-4 pl-2"
                        style={{ borderLeftColor: statusAccent[item.status] }}
                      >
                        <div className="font-mono text-xs font-semibold">{item.skuId}</div>
                        <div className="text-muted-foreground mt-0.5 font-mono text-xs">
                          {item.warehouseId}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{item.locationCode || "-"}</TableCell>
                    <TableCell numeric>{item.totalStock}</TableCell>
                    <TableCell numeric>{item.availableStock}</TableCell>
                    <TableCell numeric>{item.lockedStock}</TableCell>
                    <TableCell numeric>{item.safetyStock}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="bg-muted h-1.5 w-20 overflow-hidden rounded-full">
                          <div
                            className={cn("h-full rounded-full", statusBar[item.status])}
                            style={{ width: Math.min(percent, 100) + "%" }}
                          />
                        </div>
                        <span className="text-muted-foreground text-xs tabular-nums">
                          {percent}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={config.variant}>{config.label}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{item.updatedAt}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 gap-1 px-2 text-xs"
                          onClick={() => {
                            setAdjustTarget(item);
                            adjustForm.reset(blankAdjust);
                          }}
                        >
                          <SlidersHorizontal />
                          调整
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 gap-1 px-2 text-xs"
                          onClick={() => {
                            setTransferTarget(item);
                            transferForm.reset(blankTransfer);
                          }}
                        >
                          <ArrowRightLeft />
                          调拨
                        </Button>
                      </div>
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

      <Dialog
        open={Boolean(adjustTarget)}
        onOpenChange={(open) => !open && setAdjustTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>调整库存 · {adjustTarget?.skuId ?? ""}</DialogTitle>
            <DialogDescription>
              变动数量为有符号数：正数增加，负数减少。
            </DialogDescription>
          </DialogHeader>
          <Form {...adjustForm}>
            <form onSubmit={submitAdjust} className="space-y-4">
              <FormField
                control={adjustForm.control}
                name="adjustType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>调整类型</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="选择类型" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(ADJUST_TYPE_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={adjustForm.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>变动数量（正数增加 / 负数减少）</FormLabel>
                    <FormControl>
                      <Input type="number" step={1} min={-1000000} max={1000000} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {adjustPreview && (
                <div className="rounded-lg border border-[var(--color-border-secondary)] px-3 py-2 text-xs">
                  <div className="flex items-center justify-between py-0.5">
                    <span className="text-muted-foreground">调整类型</span>
                    <span className="font-medium">
                      {ADJUST_TYPE_LABELS[Number(adjustType) || 6]}（
                      {adjustQuantity > 0 ? "+" : ""}
                      {adjustQuantity}）
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-0.5">
                    <span className="text-muted-foreground">可用库存</span>
                    <span className="font-medium tabular-nums">
                      {adjustPreview.availableBefore} →{" "}
                      <span
                        className={
                          adjustPreview.availableAfter < 0
                            ? "text-[var(--color-error)]"
                            : "text-[var(--color-success)]"
                        }
                      >
                        {adjustPreview.availableAfter}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-0.5">
                    <span className="text-muted-foreground">总库存</span>
                    <span className="font-medium tabular-nums">
                      {adjustPreview.totalBefore} → {adjustPreview.totalAfter}
                    </span>
                  </div>
                  {adjustPreview.availableAfter < 0 && (
                    <div className="mt-1 text-[var(--color-error)]">
                      调整后可用库存不能为负。
                    </div>
                  )}
                </div>
              )}

              <FormField
                control={adjustForm.control}
                name="remark"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>备注</FormLabel>
                    <FormControl>
                      <Textarea rows={2} maxLength={200} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setAdjustTarget(null)}>
                  取消
                </Button>
                <Button type="submit" disabled={adjustStock.isPending}>
                  {adjustStock.isPending ? "提交中…" : "提交"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(transferTarget)}
        onOpenChange={(open) => !open && setTransferTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>库存调拨 · {transferTarget?.skuId ?? ""}</DialogTitle>
            <DialogDescription>从当前仓库调拨到目标仓库，源仓可用库存必须充足。</DialogDescription>
          </DialogHeader>
          <Form {...transferForm}>
            <form onSubmit={submitTransfer} className="space-y-4">
              <div>
                <FormLabel>源仓库</FormLabel>
                <Input value={transferTarget?.warehouseId ?? ""} disabled readOnly className="mt-2" />
              </div>
              <FormField
                control={transferForm.control}
                name="toWarehouseId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>目标仓库 ID</FormLabel>
                    <FormControl>
                      <Input placeholder="目标仓库 UUID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={transferForm.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>调拨数量</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={1000000} step={1} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {transferPreview && (
                <div className="rounded-lg border border-[var(--color-border-secondary)] px-3 py-2 text-xs">
                  <div className="flex items-center justify-between py-0.5">
                    <span className="text-muted-foreground">源仓可用库存</span>
                    <span className="font-medium tabular-nums">
                      {transferPreview.sourceAvailableBefore} →{" "}
                      <span
                        className={
                          transferPreview.feasible
                            ? "text-[var(--color-success)]"
                            : "text-[var(--color-error)]"
                        }
                      >
                        {transferPreview.sourceAvailableAfter}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-0.5">
                    <span className="text-muted-foreground">目标仓预计增加</span>
                    <span className="font-medium tabular-nums">+{transferPreview.quantity}</span>
                  </div>
                  {!transferPreview.feasible && (
                    <div className="mt-1 text-[var(--color-error)]">
                      调拨数量必须大于 0 且不超过源仓可用库存。
                    </div>
                  )}
                </div>
              )}

              <FormField
                control={transferForm.control}
                name="remark"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>备注</FormLabel>
                    <FormControl>
                      <Textarea rows={2} maxLength={200} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setTransferTarget(null)}>
                  取消
                </Button>
                <Button type="submit" disabled={transferStock.isPending}>
                  {transferStock.isPending ? "提交中…" : "提交"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={initOpen} onOpenChange={setInitOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>初始化库存</DialogTitle>
            <DialogDescription>为尚未建库存的 SKU + 仓库组合写入初始数量。</DialogDescription>
          </DialogHeader>
          <Form {...initForm}>
            <form onSubmit={submitInit} className="space-y-4">
              <FormField
                control={initForm.control}
                name="skuId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>SKU ID</FormLabel>
                    <FormControl>
                      <Input placeholder="SKU UUID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={initForm.control}
                name="warehouseId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>仓库 ID</FormLabel>
                    <FormControl>
                      <Input placeholder="仓库 UUID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={initForm.control}
                name="initialStock"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>初始库存</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} max={10000000} step={1} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setInitOpen(false)}>
                  取消
                </Button>
                <Button type="submit" disabled={initStock.isPending}>
                  {initStock.isPending ? "提交中…" : "提交"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
