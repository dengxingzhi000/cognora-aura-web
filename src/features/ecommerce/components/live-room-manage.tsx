"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { Play, Square } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { TableEmpty, TableLoading } from "@/components/ui/table-shell";
import { toApiError } from "@/lib/api/envelope";
import { liveApi } from "@/lib/api/services/ecommerce";
import type { LiveRoom } from "@/lib/api/contracts/ecommerce";
import CrudPanel, { type CrudColumn, type CrudField } from "./crud-panel";
import {
  formatAmount,
  formatDateTime,
  liveRoomStatusMap,
  textStatusMeta,
} from "../lib/status";

const columns: CrudColumn<LiveRoom>[] = [
  {
    key: "roomNo",
    header: "房间号",
    render: (row) => row.roomNo ?? "#" + row.id,
  },
  { key: "title", header: "直播标题", render: (row) => row.title },
  {
    key: "anchor",
    header: "主播",
    render: (row) => row.anchorName ?? row.anchorId ?? "—",
  },
  {
    key: "status",
    header: "状态",
    render: (row) => {
      const meta = textStatusMeta(liveRoomStatusMap, row.status);
      return <Badge variant={meta.tone}>{meta.label}</Badge>;
    },
  },
  {
    key: "viewers",
    header: "观看 / 峰值",
    render: (row) =>
      (row.viewerCount ?? 0).toLocaleString() +
      " / " +
      (row.peakViewerCount ?? 0).toLocaleString(),
  },
  {
    key: "likes",
    header: "点赞",
    render: (row) => (row.likeCount ?? 0).toLocaleString(),
  },
  {
    key: "tips",
    header: "打赏",
    render: (row) =>
      formatAmount(row.tipTotalAmount) + " · " + (row.tipCount ?? 0) + " 笔",
  },
  {
    key: "rating",
    header: "评分",
    render: (row) =>
      Number(row.ratingAvg ?? 0).toFixed(1) +
      " 分（" +
      (row.reviewCount ?? 0) +
      " 条）",
  },
  {
    key: "startedAt",
    header: "开播时间",
    render: (row) => formatDateTime(row.startedAt),
  },
];

const fields: CrudField[] = [
  { name: "title", label: "直播标题", required: true, wide: true },
  { name: "anchorName", label: "主播名称" },
  { name: "anchorId", label: "主播 ID" },
  { name: "coverUrl", label: "封面地址", wide: true },
  {
    name: "scheduledStartAt",
    label: "计划开播（ISO）",
    placeholder: "2026-12-20T20:00:00",
  },
  { name: "replayUrl", label: "回放地址", wide: true },
  { name: "description", label: "直播简介", type: "textarea", wide: true },
];

const statusOptions = [
  { value: "PENDING", label: "待开播" },
  { value: "LIVE", label: "直播中" },
  { value: "ENDED", label: "已结束" },
];

export default function LiveRoomManage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("ALL");
  const [keyword, setKeyword] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);

  const startRoom = useMutation({
    mutationFn: (id: string) => liveApi.rooms.start(id),
    onSuccess: () => {
      toast.success("直播间已开播");
      void queryClient.invalidateQueries({ queryKey: ["ecommerce", "live-rooms"] });
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const endRoom = useMutation({
    mutationFn: (id: string) => liveApi.rooms.end(id),
    onSuccess: () => {
      toast.success("直播已结束");
      void queryClient.invalidateQueries({ queryKey: ["ecommerce", "live-rooms"] });
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const detailQuery = useQuery({
    queryKey: ["ecommerce", "live-rooms", "detail", detailId],
    queryFn: () => liveApi.rooms.detail(detailId as string),
    enabled: detailId !== null,
  });

  const rankQuery = useQuery({
    queryKey: ["ecommerce", "live-rooms", "rank", detailId],
    queryFn: () => liveApi.tips.rank(detailId as string),
    enabled: detailId !== null,
  });

  const detail = detailQuery.data;
  const products = detail?.products ?? [];
  const rank = rankQuery.data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="电商中心"
        title="直播间"
        description="建房间、排期开播与下播；观看、点赞、打赏与评分都汇总在房间行上。"
      />

      <CrudPanel<LiveRoom>
        title="直播间管理"
        description="状态只能通过开播/下播推进，表单不提供直接改状态。封面与回放填可访问的地址即可。"
        queryKey="live-rooms"
        load={(page, size) =>
          liveApi.rooms.page({
            page,
            size,
            status: status === "ALL" ? undefined : status,
            keyword: keyword.trim() || undefined,
          })
        }
        queryParams={{ status, keyword }}
        columns={columns}
        rowKey={(row) => row.id}
        fields={fields}
        createLabel="新建直播间"
        onCreate={(payload) =>
          liveApi.rooms.create(payload as Partial<LiveRoom>)
        }
        onEdit={(row, payload) =>
          liveApi.rooms.update(row.id, payload as Partial<LiveRoom>)
        }
        onDelete={(row) => liveApi.rooms.remove(row.id)}
        rowActions={(row) => (
          <>
            <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs">
              <Link href={"/shop/live/" + row.id} target="_blank" rel="noreferrer">
                前台预览
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setDetailId(row.id)}
            >
              详情
            </Button>
            {row.status === "LIVE" ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                disabled={endRoom.isPending}
                onClick={() => endRoom.mutate(row.id)}
              >
                <Square />
                下播
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                disabled={startRoom.isPending}
                onClick={() => startRoom.mutate(row.id)}
              >
                <Play />
                开播
              </Button>
            )}
          </>
        )}
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger size="sm" className="w-32 text-xs">
                <SelectValue placeholder="全部状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">全部状态</SelectItem>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="按标题搜索"
              className="h-8 w-52 text-xs"
            />
          </div>
        }
        emptyHint="还没有直播间，点击「新建直播间」排一场。"
      />

      <Dialog
        open={detailId !== null}
        onOpenChange={(open) => !open && setDetailId(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{detail?.room.title ?? "直播间详情"}</DialogTitle>
            <DialogDescription>
              房间号 {detail?.room.roomNo ?? detailId} · 状态 
              {textStatusMeta(liveRoomStatusMap, detail?.room.status).label}
            </DialogDescription>
          </DialogHeader>

          {detailQuery.isLoading ? (
            <TableLoading />
          ) : (
            <div className="max-h-[65vh] space-y-5 overflow-y-auto">
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">
                  小黄车（{products.length}）
                </h3>
                {products.length === 0 ? (
                  <TableEmpty>这个直播间还没有上商品。</TableEmpty>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>商品</TableHead>
                        <TableHead numeric>价格</TableHead>
                        <TableHead numeric>库存</TableHead>
                        <TableHead numeric>点击</TableHead>
                        <TableHead>状态</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {products.map((product) => (
                        <TableRow key={product.id}>
                          <TableCell>
                            <span className="font-medium">
                              {product.productName ?? "#" + product.productId}
                            </span>
                            {product.skuName ? (
                              <span className="text-muted-foreground ml-1 text-xs">
                                {product.skuName}
                              </span>
                            ) : null}
                            {product.pinned ? (
                              <Badge variant="success" className="ml-2">
                                讲解中
                              </Badge>
                            ) : null}
                          </TableCell>
                          <TableCell numeric>{formatAmount(product.price)}</TableCell>
                          <TableCell numeric>{product.stock ?? 0}</TableCell>
                          <TableCell numeric>
                            {(product.clickCount ?? 0).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                product.status === "ON_SHELF" ? "success" : "secondary"
                              }
                            >
                              {product.status === "ON_SHELF" ? "已上架" : "已下架"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-semibold">打赏榜（前 10）</h3>
                {rank.length === 0 ? (
                  <TableEmpty>这场直播还没有已支付的打赏。</TableEmpty>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>用户</TableHead>
                        <TableHead numeric>打赏金额</TableHead>
                        <TableHead numeric>礼物数</TableHead>
                        <TableHead numeric>笔数</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rank.map((item) => (
                        <TableRow key={item.userId}>
                          <TableCell className="font-mono text-xs">
                            {item.userId}
                          </TableCell>
                          <TableCell numeric>
                            {formatAmount(item.totalAmount)}
                          </TableCell>
                          <TableCell numeric>{item.quantity ?? 0}</TableCell>
                          <TableCell numeric>{item.tipCount ?? 0}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </section>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
