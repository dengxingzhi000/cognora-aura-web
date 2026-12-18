"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { toApiError } from "@/lib/api/envelope";
import type { LiveGift } from "@/lib/api/contracts/ecommerce";
import { liveApi } from "@/lib/api/services/ecommerce";
import CrudPanel, { type CrudColumn, type CrudField } from "./crud-panel";
import { formatAmount, formatDateTime } from "../lib/status";

const columns: CrudColumn<LiveGift>[] = [
  { key: "name", header: "礼物", render: (row) => row.name },
  {
    key: "price",
    header: "单价",
    render: (row) => formatAmount(row.price) + " " + (row.currency ?? "CNY"),
  },
  { key: "sortOrder", header: "排序", render: (row) => row.sortOrder ?? 0 },
  {
    key: "enabled",
    header: "状态",
    render: (row) =>
      row.enabled ? (
        <Badge variant="success">已启用</Badge>
      ) : (
        <Badge variant="secondary">已停用</Badge>
      ),
  },
  { key: "updatedAt", header: "更新时间", render: (row) => formatDateTime(row.updatedAt) },
];

const fields: CrudField[] = [
  { name: "name", label: "礼物名称", required: true },
  { name: "price", label: "单价", type: "number", required: true },
  { name: "currency", label: "币种", placeholder: "CNY" },
  { name: "iconUrl", label: "图标地址", wide: true },
  { name: "sortOrder", label: "排序（越小越靠前）", type: "number" },
  {
    name: "enabled",
    label: "启用状态",
    type: "select",
    defaultValue: "true",
    options: [
      { value: "true", label: "启用" },
      { value: "false", label: "停用" },
    ],
  },
];

/** 表单里的单选值都是字符串，落库前显式转成布尔，避免依赖类型转换。 */
function toGiftPayload(payload: Record<string, unknown>): Partial<LiveGift> {
  const next: Record<string, unknown> = { ...payload };
  if (typeof next.enabled === "string") next.enabled = next.enabled === "true";
  return next as Partial<LiveGift>;
}

export default function LiveGiftManage() {
  const queryClient = useQueryClient();

  const toggle = useMutation({
    mutationFn: (row: LiveGift) =>
      liveApi.gifts.update(row.id, { enabled: !row.enabled }),
    onSuccess: (_, row) => {
      toast.success(row.enabled ? "礼物已停用" : "礼物已启用");
      void queryClient.invalidateQueries({ queryKey: ["ecommerce", "live-gifts"] });
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="电商中心"
        title="直播礼物"
        description="打赏金额按礼物单价 × 数量计算；停用的礼物不再出现在可送列表里。"
      />

      <CrudPanel<LiveGift>
        title="礼物目录"
        description="历史打赏流水保留礼物名称快照，删除礼物不会影响已产生的打赏记录。"
        queryKey="live-gifts"
        load={(page, size) => liveApi.gifts.page({ page, size })}
        columns={columns}
        rowKey={(row) => row.id}
        fields={fields}
        createLabel="新建礼物"
        onCreate={(payload) => liveApi.gifts.create(toGiftPayload(payload))}
        onEdit={(row, payload) =>
          liveApi.gifts.update(row.id, toGiftPayload(payload))
        }
        onDelete={(row) => liveApi.gifts.remove(row.id)}
        rowActions={(row) => (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={toggle.isPending}
            onClick={() => toggle.mutate(row)}
          >
            {row.enabled ? "停用" : "启用"}
          </Button>
        )}
        emptyHint="礼物目录还是空的，点击「新建礼物」添加第一个。"
      />
    </div>
  );
}
