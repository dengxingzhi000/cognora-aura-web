"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { message } from "antd";
import { Search } from "lucide-react";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { mallCatalogApi } from "@/lib/api/services/ecommerce";
import type { ProductDisplay } from "@/lib/api/contracts/ecommerce";
import { toApiError } from "@/lib/api/envelope";
import CrudPanel, { type CrudColumn } from "@/features/ecommerce/components/crud-panel";
import { formatDateTime, toNumberOrUndefined } from "@/features/ecommerce/lib/status";

const columns: CrudColumn<ProductDisplay>[] = [
  {
    key: "title",
    header: "商品标题",
    render: (row) => (
      <div>
        <p className="font-medium">{row.title}</p>
        <p className="text-muted-foreground text-[11px]">
          {row.subtitle || "—"}
        </p>
      </div>
    ),
  },
  { key: "productId", header: "商品 ID", render: (row) => row.productId },
  { key: "sellerId", header: "卖家 ID", render: (row) => row.sellerId ?? "—" },
  { key: "priceRange", header: "价格区间", render: (row) => row.priceRange ?? "—" },
  {
    key: "stats",
    header: "销量 / 评价",
    render: (row) => `${row.salesCount ?? 0} / ${row.reviewCount ?? 0}`,
  },
  {
    key: "rating",
    header: "评分",
    render: (row) => (row.rating == null ? "—" : row.rating.toFixed(2)),
  },
  {
    key: "status",
    header: "状态",
    render: (row) => (
      <Badge variant={row.status === 1 ? "success" : "secondary"}>
        {row.status === 1 ? "上架" : "下架"}
      </Badge>
    ),
  },
  {
    key: "createdAt",
    header: "创建时间",
    render: (row) => formatDateTime(row.createdAt),
  },
];

const EMPTY_STATS = { rating: "", reviewDelta: "0", salesDelta: "0" };

export default function ProductDisplayPage() {
  const queryClient = useQueryClient();

  const [statsTarget, setStatsTarget] = useState<ProductDisplay | null>(null);
  const [statsForm, setStatsForm] = useState(EMPTY_STATS);

  const [lookupDraft, setLookupDraft] = useState("");
  const [lookupId, setLookupId] = useState<number | null>(null);

  const lookupQuery = useQuery({
    queryKey: ["ecommerce", "product-display-detail", lookupId],
    queryFn: () => mallCatalogApi.display.byProduct(lookupId!),
    enabled: lookupId !== null,
  });

  const refreshStats = useMutation({
    mutationFn: () =>
      mallCatalogApi.display.refreshStats(statsTarget!.productId, {
        rating: toNumberOrUndefined(statsForm.rating),
        reviewDelta: toNumberOrUndefined(statsForm.reviewDelta) ?? 0,
        salesDelta: toNumberOrUndefined(statsForm.salesDelta) ?? 0,
      }),
    onSuccess: () => {
      message.success("聚合已刷新");
      setStatsTarget(null);
      setStatsForm(EMPTY_STATS);
      void queryClient.invalidateQueries({
        queryKey: ["ecommerce", "product-display"],
      });
    },
    onError: (error) => message.error(toApiError(error).message),
  });

  const lookup = () => {
    const value = toNumberOrUndefined(lookupDraft);
    if (value === undefined || value <= 0) {
      message.error("请填写有效的商品 ID");
      return;
    }
    setLookupId(value);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="电商配置"
        title="商品展示位"
        description="前台列表/详情用的反规范化副本：标题、主图、价格区间与评分销量聚合。"
      />

      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          lookup();
        }}
      >
        <Input
          className="h-8 w-56 text-xs"
          value={lookupDraft}
          onChange={(event) => setLookupDraft(event.target.value)}
          placeholder="按商品 ID 查展示位"
        />
        <Button type="submit" size="sm" variant="outline">
          <Search />
          查询
        </Button>
      </form>

      <CrudPanel<ProductDisplay>
        title="展示位列表"
        description="同一个商品 ID 幂等维护：已存在则更新，不存在则新建。"
        queryKey="product-display"
        load={(page, size) => mallCatalogApi.display.page({ page, size })}
        columns={columns}
        rowKey={(row) => row.id}
        createLabel="维护展示位"
        fields={[
          {
            name: "productId",
            label: "商品 ID",
            type: "number",
            required: true,
            placeholder: "如 101",
          },
          {
            name: "sellerId",
            label: "卖家 ID",
            type: "number",
            placeholder: "可选",
          },
          { name: "title", label: "标题", required: true },
          { name: "subtitle", label: "副标题", wide: true },
          { name: "priceRange", label: "价格区间", placeholder: "如 8999 - 10999" },
          { name: "mainImage", label: "主图地址" },
          {
            name: "status",
            label: "状态",
            type: "select",
            defaultValue: "1",
            options: [
              { value: "1", label: "上架" },
              { value: "0", label: "下架" },
            ],
          },
        ]}
        onCreate={(payload) => mallCatalogApi.display.upsert(payload)}
        onDelete={(row) => mallCatalogApi.display.remove(row.id)}
        rowActions={(row) => (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => {
              setStatsForm(EMPTY_STATS);
              setStatsTarget(row);
            }}
          >
            刷新聚合
          </Button>
        )}
        emptyHint="还没有展示位。前台展示依赖这份副本，可先按商品 ID 生成一条。"
      />

      <Dialog
        open={statsTarget !== null}
        onOpenChange={(open) => !open && setStatsTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>刷新评分销量聚合</DialogTitle>
            <DialogDescription>
              商品 {statsTarget?.title ?? ""}（ID {statsTarget?.productId ?? "—"}）：
              评分按累计均值近似，评论数与销量按增量累加。
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label className="text-xs">本次评分</Label>
              <Input
                type="number"
                min={1}
                max={5}
                value={statsForm.rating}
                onChange={(event) =>
                  setStatsForm((prev) => ({ ...prev, rating: event.target.value }))
                }
                placeholder="1-5"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">评论增量</Label>
              <Input
                type="number"
                value={statsForm.reviewDelta}
                onChange={(event) =>
                  setStatsForm((prev) => ({
                    ...prev,
                    reviewDelta: event.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">销量增量</Label>
              <Input
                type="number"
                value={statsForm.salesDelta}
                onChange={(event) =>
                  setStatsForm((prev) => ({
                    ...prev,
                    salesDelta: event.target.value,
                  }))
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setStatsTarget(null)}>
              取消
            </Button>
            <Button
              disabled={refreshStats.isPending}
              onClick={() => refreshStats.mutate()}
            >
              提交
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={lookupId !== null}
        onOpenChange={(open) => !open && setLookupId(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>商品展示副本</DialogTitle>
            <DialogDescription>商品 ID {lookupId ?? "—"}</DialogDescription>
          </DialogHeader>

          {lookupQuery.isLoading ? (
            <p className="text-muted-foreground text-xs">查询中…</p>
          ) : lookupQuery.isError ? (
            <p className="text-destructive text-xs">
              查询失败：{toApiError(lookupQuery.error).message}
            </p>
          ) : lookupQuery.data ? (
            <dl className="grid gap-3 sm:grid-cols-2">
              <Info label="展示位 ID" value={String(lookupQuery.data.id)} />
              <Info label="商品 ID" value={String(lookupQuery.data.productId)} />
              <Info label="标题" value={lookupQuery.data.title} wide />
              <Info label="副标题" value={lookupQuery.data.subtitle || "—"} wide />
              <Info label="价格区间" value={lookupQuery.data.priceRange || "—"} />
              <Info
                label="评分"
                value={
                  lookupQuery.data.rating == null
                    ? "—"
                    : lookupQuery.data.rating.toFixed(2)
                }
              />
              <Info
                label="销量 / 评价"
                value={`${lookupQuery.data.salesCount ?? 0} / ${
                  lookupQuery.data.reviewCount ?? 0
                }`}
              />
              <Info
                label="状态"
                value={lookupQuery.data.status === 1 ? "上架" : "下架"}
              />
            </dl>
          ) : (
            <p className="text-muted-foreground text-xs">
              该商品还没有展示位。
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setLookupId(null)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Info({
  label,
  value,
  wide,
}: {
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <div
      className={
        wide
          ? "rounded-lg border border-[var(--color-border-secondary)] px-3 py-2 sm:col-span-2"
          : "rounded-lg border border-[var(--color-border-secondary)] px-3 py-2"
      }
    >
      <dt className="text-muted-foreground text-[10px] tracking-[0.08em] uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 text-[12px] break-all">{value}</dd>
    </div>
  );
}
