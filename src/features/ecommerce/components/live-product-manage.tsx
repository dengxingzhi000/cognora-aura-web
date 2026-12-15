"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { Pin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toApiError } from "@/lib/api/envelope";
import type { MpPage } from "@/lib/api/contracts/page";
import type { LiveProductLink } from "@/lib/api/contracts/ecommerce";
import { liveApi } from "@/lib/api/services/ecommerce";
import CrudPanel, { type CrudColumn, type CrudField } from "./crud-panel";
import {
  formatAmount,
  liveProductStatusMap,
  textStatusMeta,
} from "../lib/status";

const emptyPage = (page: number, size: number): MpPage<LiveProductLink> => ({
  records: [],
  total: 0,
  size,
  current: page,
});

const columns: CrudColumn<LiveProductLink>[] = [
  {
    key: "product",
    header: "商品",
    render: (row) => (
      <div className="flex flex-col">
        <span className="font-medium">
          {row.productName ?? "#" + row.productId}
        </span>
        <span className="text-muted-foreground text-xs">
          {row.skuName ?? "SKU " + (row.skuId ?? "—")}
        </span>
      </div>
    ),
  },
  {
    key: "price",
    header: "现价 / 原价",
    render: (row) =>
      formatAmount(row.price) + " / " + formatAmount(row.originalPrice),
  },
  {
    key: "stock",
    header: "库存 / 已售",
    render: (row) => (row.stock ?? 0) + " / " + (row.soldCount ?? 0),
  },
  {
    key: "clickCount",
    header: "点击",
    render: (row) => (row.clickCount ?? 0).toLocaleString(),
  },
  { key: "sortOrder", header: "排序", render: (row) => row.sortOrder ?? 0 },
  {
    key: "status",
    header: "状态",
    render: (row) => {
      const meta = textStatusMeta(liveProductStatusMap, row.status);
      return <Badge variant={meta.tone}>{meta.label}</Badge>;
    },
  },
  {
    key: "pinned",
    header: "讲解",
    render: (row) =>
      row.pinned ? (
        <Badge variant="success">讲解中</Badge>
      ) : (
        <span className="text-muted-foreground text-xs">—</span>
      ),
  },
];

const fields: CrudField[] = [
  { name: "productId", label: "商品 ID", type: "number", required: true },
  { name: "skuId", label: "SKU ID", type: "number" },
  { name: "productName", label: "商品名称" },
  { name: "skuName", label: "SKU 名称" },
  { name: "imageUrl", label: "主图地址", wide: true },
  { name: "price", label: "直播价", type: "number" },
  { name: "originalPrice", label: "原价", type: "number" },
  { name: "stock", label: "可售库存", type: "number" },
  { name: "sortOrder", label: "排序（越小越靠前）", type: "number" },
  {
    name: "status",
    label: "上架状态",
    type: "select",
    defaultValue: "ON_SHELF",
    options: [
      { value: "ON_SHELF", label: "已上架" },
      { value: "OFF_SHELF", label: "已下架" },
    ],
  },
];

export default function LiveProductManage() {
  const queryClient = useQueryClient();
  const [roomId, setRoomId] = useState("");
  const [status, setStatus] = useState("ALL");

  const roomsQuery = useQuery({
    queryKey: ["ecommerce", "live-rooms", "options"],
    queryFn: () => liveApi.rooms.page({ page: 1, size: 100 }),
  });

  const pin = useMutation({
    mutationFn: (row: LiveProductLink) =>
      liveApi.products.pin(row.id, !row.pinned),
    onSuccess: (_, row) => {
      toast.success(row.pinned ? "已取消讲解" : "已设为讲解中");
      void queryClient.invalidateQueries({ queryKey: ["ecommerce", "live-products"] });
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const rooms = roomsQuery.data?.records ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="电商中心"
        title="小黄车商品"
        description="直播间讲解位的商品快照：上下架、排序与讲解状态都在这里维护。"
      />

      <CrudPanel<LiveProductLink>
        title="直播商品链接"
        description="同一时刻一个直播间只有一个商品处于讲解中，切换时上一个会自动取消。"
        queryKey="live-products"
        load={(page, size) =>
          roomId
            ? liveApi.products.page(roomId, {
                page,
                size,
                status: status === "ALL" ? undefined : status,
              })
            : Promise.resolve(emptyPage(page, size))
        }
        queryParams={{ roomId, status }}
        columns={columns}
        rowKey={(row) => row.id}
        fields={roomId ? fields : []}
        createLabel="上商品链接"
        onCreate={(payload) =>
          liveApi.products.create(roomId, payload as Partial<LiveProductLink>)
        }
        onEdit={(row, payload) =>
          liveApi.products.update(row.id, payload as Partial<LiveProductLink>)
        }
        onDelete={(row) => liveApi.products.remove(row.id)}
        rowActions={(row) => (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={pin.isPending}
            onClick={() => pin.mutate(row)}
          >
            <Pin />
            {row.pinned ? "取消讲解" : "讲解"}
          </Button>
        )}
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={roomId} onValueChange={setRoomId}>
              <SelectTrigger size="sm" className="w-64 text-xs">
                <SelectValue placeholder="选择直播间" />
              </SelectTrigger>
              <SelectContent>
                {rooms.map((room) => (
                  <SelectItem key={room.id} value={String(room.id)}>
                    {(room.roomNo ?? "#" + room.id) + " · " + room.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger size="sm" className="w-32 text-xs">
                <SelectValue placeholder="全部状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">全部状态</SelectItem>
                <SelectItem value="ON_SHELF">已上架</SelectItem>
                <SelectItem value="OFF_SHELF">已下架</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
        emptyHint={
          roomId
            ? "这个直播间还没有上商品，点击「上商品链接」登记。"
            : "先在上方选择一个直播间。"
        }
      />
    </div>
  );
}
