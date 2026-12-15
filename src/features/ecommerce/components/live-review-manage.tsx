"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toApiError } from "@/lib/api/envelope";
import type { LiveReview } from "@/lib/api/contracts/ecommerce";
import { liveApi } from "@/lib/api/services/ecommerce";
import CrudPanel, { type CrudColumn } from "./crud-panel";
import {
  formatDateTime,
  liveReviewStatusMap,
  textStatusMeta,
} from "../lib/status";

const columns: CrudColumn<LiveReview>[] = [
  { key: "roomId", header: "直播间", render: (row) => row.roomId ?? "—" },
  {
    key: "user",
    header: "用户",
    render: (row) => (
      <span className="font-mono text-xs">
        {row.anonymous ? "匿名" : (row.userId ?? "—")}
      </span>
    ),
  },
  { key: "rating", header: "评分", render: (row) => (row.rating ?? 0) + " 分" },
  {
    key: "content",
    header: "内容",
    render: (row) => {
      const text = row.content ?? "";
      return text.length > 40 ? text.slice(0, 40) + "…" : text || "—";
    },
  },
  {
    key: "status",
    header: "状态",
    render: (row) => {
      const meta = textStatusMeta(liveReviewStatusMap, row.status);
      return <Badge variant={meta.tone}>{meta.label}</Badge>;
    },
  },
  {
    key: "reply",
    header: "回复",
    render: (row) =>
      row.replyContent ? (
        <Badge variant="info">已回复</Badge>
      ) : (
        <span className="text-muted-foreground text-xs">—</span>
      ),
  },
  {
    key: "createdAt",
    header: "提交时间",
    render: (row) => formatDateTime(row.createdAt),
  },
];

type ReviewAction = { type: "moderate" | "reply"; row: LiveReview };

export default function LiveReviewManage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("ALL");
  const [roomId, setRoomId] = useState("");
  const [action, setAction] = useState<ReviewAction | null>(null);
  const [moderateStatus, setModerateStatus] = useState("APPROVED");
  const [reason, setReason] = useState("");
  const [reply, setReply] = useState("");

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["ecommerce", "live-reviews"] });

  const moderate = useMutation({
    mutationFn: (input: { id: string; status: string; reason?: string }) =>
      liveApi.reviews.moderate(input.id, input.status, input.reason),
    onSuccess: () => {
      toast.success("审核结果已保存");
      setAction(null);
      void invalidate();
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const replyMutation = useMutation({
    mutationFn: (input: { id: string; content: string }) =>
      liveApi.reviews.reply(input.id, input.content),
    onSuccess: () => {
      toast.success("回复已提交");
      setAction(null);
      void invalidate();
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const openModerate = (row: LiveReview) => {
    setModerateStatus("APPROVED");
    setReason("");
    setAction({ type: "moderate", row });
  };

  const openReply = (row: LiveReview) => {
    setReply(row.replyContent ?? "");
    setAction({ type: "reply", row });
  };

  const submit = () => {
    if (!action) return;
    if (action.type === "reply") {
      if (!reply.trim()) {
        toast.error("请填写回复内容");
        return;
      }
      replyMutation.mutate({ id: action.row.id, content: reply.trim() });
      return;
    }
    if (moderateStatus === "REJECTED" && !reason.trim()) {
      toast.error("驳回需要填写原因");
      return;
    }
    moderate.mutate({
      id: action.row.id,
      status: moderateStatus,
      reason: reason.trim() || undefined,
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="电商中心"
        title="直播评价"
        description="观众打分默认待审核，通过后才对外展示并计入直播间评分。"
      />

      <CrudPanel<LiveReview>
        title="评价审核"
        description="驳回的评价不计分；回复对观众可见，可重复编辑。"
        queryKey="live-reviews"
        load={(page, size) =>
          liveApi.reviews.page({
            page,
            size,
            roomId: roomId || undefined,
            status: status === "ALL" ? undefined : status,
          })
        }
        queryParams={{ roomId, status }}
        columns={columns}
        rowKey={(row) => row.id}
        onDelete={(row) => liveApi.reviews.remove(row.id)}
        rowActions={(row) => (
          <>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => openModerate(row)}
            >
              审核
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => openReply(row)}
            >
              回复
            </Button>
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
                <SelectItem value="PENDING">待审核</SelectItem>
                <SelectItem value="APPROVED">已通过</SelectItem>
                <SelectItem value="REJECTED">已驳回</SelectItem>
              </SelectContent>
            </Select>
            <Input
              value={roomId}
              onChange={(event) => setRoomId(event.target.value)}
              placeholder="按直播间 ID 过滤"
              className="h-8 w-44 text-xs"
            />
          </div>
        }
        emptyHint="没有符合条件的评价。"
      />

      <Dialog
        open={action !== null}
        onOpenChange={(open) => !open && setAction(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {action?.type === "reply" ? "回复评价" : "审核评价"}
            </DialogTitle>
            <DialogDescription>
              评价 #{action?.row.id} · 直播间 {action?.row.roomId ?? "—"}
            </DialogDescription>
          </DialogHeader>

          {action?.type === "reply" ? (
            <div className="space-y-1">
              <Label className="text-xs">回复内容</Label>
              <Textarea
                rows={4}
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                placeholder="向观众说明情况或致谢"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">审核结果</Label>
                <Select value={moderateStatus} onValueChange={setModerateStatus}>
                  <SelectTrigger size="sm" className="w-full text-xs">
                    <SelectValue placeholder="选择审核结果" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="APPROVED">通过</SelectItem>
                    <SelectItem value="REJECTED">驳回</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {moderateStatus === "REJECTED" && (
                <div className="space-y-1">
                  <Label className="text-xs">驳回原因</Label>
                  <Textarea
                    rows={3}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="写清楚不通过的原因"
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setAction(null)}>
              取消
            </Button>
            <Button
              disabled={moderate.isPending || replyMutation.isPending}
              onClick={submit}
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
