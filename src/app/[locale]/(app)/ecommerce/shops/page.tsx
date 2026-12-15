"use client";

import { TableLoading } from "@/components/ui/table-shell";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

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
import { PageHeader } from "@/components/ui/page-header";
import { mallCatalogApi } from "@/lib/api/services/ecommerce";
import type { SellerShop } from "@/lib/api/contracts/ecommerce";
import { toApiError } from "@/lib/api/envelope";
import CrudPanel, { type CrudColumn } from "@/features/ecommerce/components/crud-panel";
import { formatDateTime } from "@/features/ecommerce/lib/status";

const columns: CrudColumn<SellerShop>[] = [
  {
    key: "shopName",
    header: "店铺名称",
    render: (row) => <span className="font-medium">{row.shopName}</span>,
  },
  { key: "sellerId", header: "卖家 ID", render: (row) => row.sellerId },
  {
    key: "description",
    header: "店铺简介",
    render: (row) => (
      <span className="text-muted-foreground line-clamp-1 text-xs">
        {row.shopDescription || "—"}
      </span>
    ),
  },
  {
    key: "categories",
    header: "经营类目",
    render: (row) =>
      row.categoryIds?.length ? row.categoryIds.join(", ") : "—",
  },
  {
    key: "status",
    header: "状态",
    render: (row) => (
      <Badge variant={row.status === 1 ? "success" : "secondary"}>
        {row.status === 1 ? "营业中" : "停用"}
      </Badge>
    ),
  },
  {
    key: "createdAt",
    header: "创建时间",
    render: (row) => formatDateTime(row.createdAt),
  },
];

export default function SellerShopPage() {
  const [detailId, setDetailId] = useState<number | null>(null);

  const detailQuery = useQuery({
    queryKey: ["ecommerce", "shop-detail", detailId],
    queryFn: () => mallCatalogApi.shops.detail(detailId!),
    enabled: detailId !== null,
  });

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="电商配置"
        title="卖家店铺"
        description="卖家可开多家店铺；店铺是展示位与评价回复的经营主体。"
      />

      <CrudPanel<SellerShop>
        title="店铺列表"
        description="按卖家、状态与名称筛选；新建后立即出现在商城前台店铺列表。"
        queryKey="shops"
        load={(page, size) => mallCatalogApi.shops.page({ page, size })}
        columns={columns}
        rowKey={(row) => row.id}
        createLabel="新建店铺"
        fields={[
          {
            name: "sellerId",
            label: "卖家 ID",
            type: "number",
            required: true,
            placeholder: "如 920000000000000301",
          },
          { name: "shopName", label: "店铺名称", required: true },
          { name: "shopLogo", label: "店铺 Logo 地址" },
          { name: "shopDescription", label: "店铺简介", wide: true },
          {
            name: "status",
            label: "状态",
            type: "select",
            defaultValue: "1",
            options: [
              { value: "1", label: "营业中" },
              { value: "0", label: "停用" },
            ],
          },
        ]}
        onCreate={(payload) => mallCatalogApi.shops.create(payload)}
        onEdit={(row, payload) => mallCatalogApi.shops.update(row.id, payload)}
        onDelete={(row) => mallCatalogApi.shops.remove(row.id)}
        rowActions={(row) => (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => setDetailId(row.id)}
          >
            详情
          </Button>
        )}
        emptyHint="还没有店铺，点击右上角「新建店铺」登记第一家。"
      />

      <Dialog
        open={detailId !== null}
        onOpenChange={(open) => !open && setDetailId(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>店铺详情</DialogTitle>
            <DialogDescription>按店铺 ID 读取的完整档案。</DialogDescription>
          </DialogHeader>

          {detailQuery.isLoading ? (
            <TableLoading className="p-0" rows={3} />
          ) : detailQuery.isError ? (
            <p className="text-destructive text-xs">
              加载失败：{toApiError(detailQuery.error).message}
            </p>
          ) : detailQuery.data ? (
            <dl className="grid gap-3 sm:grid-cols-2">
              <Info label="店铺 ID" value={String(detailQuery.data.id)} />
              <Info label="卖家 ID" value={String(detailQuery.data.sellerId)} />
              <Info label="店铺名称" value={detailQuery.data.shopName} />
              <Info
                label="状态"
                value={detailQuery.data.status === 1 ? "营业中" : "停用"}
              />
              <Info
                label="经营类目"
                value={detailQuery.data.categoryIds?.join(", ") || "—"}
              />
              <Info
                label="创建时间"
                value={formatDateTime(detailQuery.data.createdAt)}
              />
              <Info
                label="店铺简介"
                value={detailQuery.data.shopDescription || "—"}
                wide
              />
              <Info
                label="Logo 地址"
                value={detailQuery.data.shopLogo || "—"}
                wide
              />
            </dl>
          ) : null}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailId(null)}>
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
      <dt className="text-muted-foreground text-xs tracking-[0.08em] uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 text-xs break-all">{value}</dd>
    </div>
  );
}
