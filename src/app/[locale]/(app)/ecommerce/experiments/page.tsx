"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { message } from "antd";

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
import type { AbTest, RecommendationLog } from "@/lib/api/contracts/ecommerce";
import { promotionAdvancedApi } from "@/lib/api/services/ecommerce";
import { toApiError } from "@/lib/api/envelope";
import CrudPanel, {
  type CrudColumn,
} from "@/features/ecommerce/components/crud-panel";
import { formatDateTime } from "@/features/ecommerce/lib/status";

const abColumns: CrudColumn<AbTest>[] = [
  {
    key: "testName",
    header: "实验名称",
    render: (row) => <span className="font-medium">{row.testName || "—"}</span>,
  },
  { key: "testType", header: "类型", render: (row) => row.testType || "—" },
  {
    key: "variants",
    header: "变体",
    render: (row) =>
      row.variantsJson ? Object.keys(row.variantsJson).join(" / ") : "—",
  },
  {
    key: "split",
    header: "流量分配",
    render: (row) => (row.trafficSplit ? JSON.stringify(row.trafficSplit) : "—"),
  },
  {
    key: "status",
    header: "状态",
    render: (row) => (
      <Badge variant={row.status === 1 ? "success" : "secondary"}>
        {row.status === 1 ? "进行中" : "已停止"}
      </Badge>
    ),
  },
  {
    key: "window",
    header: "实验窗口",
    render: (row) =>
      row.startTime || row.endTime
        ? `${formatDateTime(row.startTime)} ~ ${formatDateTime(row.endTime)}`
        : "—",
  },
];

const logColumns: CrudColumn<RecommendationLog>[] = [
  { key: "productId", header: "商品 ID", render: (row) => row.productId ?? "—" },
  {
    key: "type",
    header: "曝光位",
    render: (row) => row.recommendationType || "—",
  },
  {
    key: "score",
    header: "分数",
    render: (row) => (row.score == null ? "—" : row.score.toFixed(4)),
  },
  { key: "position", header: "位置", render: (row) => row.position ?? "—" },
  {
    key: "clicked",
    header: "是否点击",
    render: (row) => (
      <Badge variant={row.clicked ? "success" : "secondary"}>
        {row.clicked ? "已点击" : "未点击"}
      </Badge>
    ),
  },
  {
    key: "createdAt",
    header: "曝光时间",
    render: (row) => formatDateTime(row.createdAt),
  },
];

export default function ExperimentsPage() {
  const queryClient = useQueryClient();

  const [assignTarget, setAssignTarget] = useState<AbTest | null>(null);
  const [assignUserId, setAssignUserId] = useState("");
  const [assignResult, setAssignResult] = useState("");

  const lookupAssignment = async () => {
    if (!assignTarget || !assignUserId.trim()) return;
    setAssignResult("查询中…");
    try {
      const assignment = await promotionAdvancedApi.abTests.assignment(
        assignTarget.id,
        assignUserId.trim()
      );
      setAssignResult(
        assignment
          ? `命中变体：${assignment.variant ?? "—"}（分配给 ${assignment.userId}）`
          : "该用户尚未分配变体"
      );
    } catch (error) {
      setAssignResult(`查询失败：${toApiError(error).message}`);
    }
  };

  const markClicked = useMutation({
    mutationFn: (log: RecommendationLog) =>
      promotionAdvancedApi.recommendations.markClicked(log.id),
    onSuccess: () => {
      message.success("已标记为点击");
      void queryClient.invalidateQueries({
        queryKey: ["ecommerce", "recommendations"],
      });
    },
    onError: (error) => message.error(toApiError(error).message),
  });

  const toggleStatus = useMutation({
    mutationFn: (test: AbTest) =>
      promotionAdvancedApi.abTests.updateStatus(
        test.id,
        test.status === 1 ? 0 : 1
      ),
    onSuccess: () => {
      message.success("实验状态已切换");
      void queryClient.invalidateQueries({ queryKey: ["ecommerce", "ab-tests"] });
    },
    onError: (error) => message.error(toApiError(error).message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="电商配置"
        title="A/B 实验与推荐"
        description="实验按 userId 稳定哈希分流；推荐日志记录曝光位、分数与点击，用于效果分析。"
      />

      <CrudPanel<AbTest>
        title="A/B 实验"
        description="变体与流量分配以 JSON 保存，保存后可再通过接口切换实验状态。"
        queryKey="ab-tests"
        load={(page, size) => promotionAdvancedApi.abTests.page({ page, size })}
        columns={abColumns}
        rowKey={(row) => row.id}
        createLabel="新建实验"
        fields={[
          { name: "testName", label: "实验名称", required: true },
          { name: "testType", label: "实验类型", placeholder: "如 UI" },
          {
            name: "variantsJson",
            label: "变体 JSON",
            type: "json",
            wide: true,
            defaultValue: '{"A": "对照组", "B": "实验组"}',
          },
          {
            name: "trafficSplit",
            label: "流量分配 JSON",
            type: "json",
            wide: true,
            defaultValue: '{"A": 50, "B": 50}',
          },
          {
            name: "status",
            label: "状态",
            type: "select",
            defaultValue: "1",
            options: [
              { value: "1", label: "进行中" },
              { value: "0", label: "已停止" },
            ],
          },
        ]}
        onCreate={(payload) => promotionAdvancedApi.abTests.create(payload)}
        onEdit={(row, payload) =>
          promotionAdvancedApi.abTests.update(row.id, payload as Partial<AbTest>)
        }
        rowActions={(row) => (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              disabled={toggleStatus.isPending}
              onClick={() => toggleStatus.mutate(row)}
            >
              {row.status === 1 ? "停止" : "启动"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => {
                setAssignUserId("");
                setAssignResult("");
                setAssignTarget(row);
              }}
            >
              查分流
            </Button>
          </div>
        )}
        emptyHint="还没有实验。"
      />

      <CrudPanel<RecommendationLog>
        title="推荐曝光日志"
        description="只读列表：曝光由前台调用上报接口写入，这里用于核对与排查。"
        queryKey="recommendations"
        load={(page, size) =>
          promotionAdvancedApi.recommendations.page({ page, size })
        }
        columns={logColumns}
        rowKey={(row) => row.id}
        rowActions={(row) => (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={row.clicked || markClicked.isPending}
            onClick={() => markClicked.mutate(row)}
          >
            标记点击
          </Button>
        )}
        emptyHint="还没有推荐曝光记录。"
      />
      <Dialog
        open={assignTarget !== null}
        onOpenChange={(open) => !open && setAssignTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>实验分流查询</DialogTitle>
            <DialogDescription>
              实验 {assignTarget?.testName ?? "—"}：按 (testId, userId) 查已分配的变体。
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label className="text-xs">用户 ID</Label>
            <Input
              value={assignUserId}
              onChange={(event) => setAssignUserId(event.target.value)}
              placeholder="如 019a0aee-0000-7000-8000-000000000101"
            />
            {assignResult && (
              <p className="text-muted-foreground text-[12px]">{assignResult}</p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignTarget(null)}>
              关闭
            </Button>
            <Button disabled={!assignUserId.trim()} onClick={() => void lookupAssignment()}>
              查询
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
