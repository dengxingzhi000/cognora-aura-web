"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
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
import { TableEmpty, TableLoading, TablePanel, TableToolbar } from "@/components/ui/table-shell";
import type { LiveTip } from "@/lib/api/contracts/ecommerce";
import { liveApi } from "@/lib/api/services/ecommerce";
import CrudPanel, { type CrudColumn } from "./crud-panel";
import { formatAmount, formatDateTime, liveTipStatusMap, textStatusMeta } from "../lib/status";

const columns: CrudColumn<LiveTip>[] = [
  {
    key: "tipNo",
    header: "打赏单号",
    render: (row) => (
      <span className="font-mono text-xs">{row.tipNo ?? "#" + row.id}</span>
    ),
  },
  { key: "roomId", header: "直播间", render: (row) => row.roomId ?? "—" },
  { key: "gift", header: "礼物", render: (row) => row.giftName ?? "—" },
  { key: "quantity", header: "数量", render: (row) => row.quantity ?? 0 },
  { key: "amount", header: "金额", render: (row) => formatAmount(row.amount) },
  {
    key: "status",
    header: "状态",
    render: (row) => {
      const meta = textStatusMeta(liveTipStatusMap, row.status);
      return <Badge variant={meta.tone}>{meta.label}</Badge>;
    },
  },
  {
    key: "paymentChannel",
    header: "支付渠道",
    render: (row) => row.paymentChannel ?? "—",
  },
  {
    key: "createdAt",
    header: "下单时间",
    render: (row) => formatDateTime(row.createdAt),
  },
];

export default function LiveTipManage() {
  const [status, setStatus] = useState("ALL");
  const [roomId, setRoomId] = useState("");

  const rankQuery = useQuery({
    queryKey: ["ecommerce", "live-tips", "rank", roomId],
    queryFn: () => liveApi.tips.rank(roomId),
    enabled: roomId !== "",
  });

  const rank = rankQuery.data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="电商中心"
        title="直播打赏"
        description="打赏在先落待支付，支付服务回写成功后才计入直播间收益与榜单。"
      />

      {roomId !== "" && (
        <TablePanel>
          <TableToolbar>
            <span className="text-muted-foreground text-xs">
              直播间 {roomId} 打赏榜（前 10）
            </span>
          </TableToolbar>
          {rankQuery.isLoading ? (
            <TableLoading />
          ) : rank.length === 0 ? (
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
                    <TableCell numeric>{formatAmount(item.totalAmount)}</TableCell>
                    <TableCell numeric>{item.quantity ?? 0}</TableCell>
                    <TableCell numeric>{item.tipCount ?? 0}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TablePanel>
      )}

      <CrudPanel<LiveTip>
        title="打赏流水"
        description="只读流水；退款与取消由支付侧驱动，这里不做人工改单。"
        queryKey="live-tips"
        load={(page, size) =>
          liveApi.tips.page({
            page,
            size,
            roomId: roomId || undefined,
            status: status === "ALL" ? undefined : status,
          })
        }
        queryParams={{ roomId, status }}
        columns={columns}
        rowKey={(row) => row.id}
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger size="sm" className="w-32 text-xs">
                <SelectValue placeholder="全部状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">全部状态</SelectItem>
                <SelectItem value="PENDING">待支付</SelectItem>
                <SelectItem value="PAID">已支付</SelectItem>
                <SelectItem value="CANCELLED">已取消</SelectItem>
                <SelectItem value="REFUNDED">已退款</SelectItem>
              </SelectContent>
            </Select>
            <Input
              value={roomId}
              onChange={(event) => setRoomId(event.target.value)}
              placeholder="按直播间 ID 过滤 / 看榜单"
              className="h-8 w-56 text-xs"
            />
          </div>
        }
        emptyHint="没有符合条件的打赏流水。"
      />
    </div>
  );
}
