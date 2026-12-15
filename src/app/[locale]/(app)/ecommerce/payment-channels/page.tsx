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
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import type { ChannelConfig, Reconciliation } from "@/lib/api/contracts/ecommerce";
import { paymentConfigApi } from "@/lib/api/services/ecommerce";
import { toApiError } from "@/lib/api/envelope";
import CrudPanel, {
  type CrudColumn,
} from "@/features/ecommerce/components/crud-panel";
import { formatDateTime } from "@/features/ecommerce/lib/status";

const channelColumns: CrudColumn<ChannelConfig>[] = [
  {
    key: "channelName",
    header: "渠道",
    render: (row) => <span className="font-medium">{row.channelName}</span>,
  },
  { key: "channelType", header: "类型", render: (row) => row.channelType || "—" },
  { key: "appId", header: "App ID", render: (row) => row.appId || "—" },
  { key: "merchantId", header: "商户号", render: (row) => row.merchantId || "—" },
  {
    key: "callbackUrl",
    header: "回调地址",
    render: (row) => (
      <span className="text-muted-foreground line-clamp-1 text-xs">
        {row.callbackUrl || "—"}
      </span>
    ),
  },
  {
    key: "status",
    header: "状态",
    render: (row) => (
      <Badge variant={row.status === 1 ? "success" : "secondary"}>
        {row.status === 1 ? "启用" : "停用"}
      </Badge>
    ),
  },
  {
    key: "createdAt",
    header: "创建时间",
    render: (row) => formatDateTime(row.createdAt),
  },
];

const reconColumns: CrudColumn<Reconciliation>[] = [
  { key: "reconDate", header: "对账日期", render: (row) => row.reconDate },
  {
    key: "channel",
    header: "渠道",
    render: (row) => <span className="font-medium">{row.channel}</span>,
  },
  {
    key: "counts",
    header: "总笔数 / 成功",
    render: (row) => `${row.totalCount ?? 0} / ${row.successCount ?? 0}`,
  },
  {
    key: "amounts",
    header: "总额 / 成功额",
    render: (row) =>
      `${(row.totalAmount ?? 0).toFixed(2)} / ${(row.successAmount ?? 0).toFixed(2)}`,
  },
  {
    key: "diff",
    header: "差异笔数 / 金额",
    render: (row) => (
      <span className={(row.diffCount ?? 0) > 0 ? "text-destructive" : ""}>
        {row.diffCount ?? 0} / {(row.diffAmount ?? 0).toFixed(2)}
      </span>
    ),
  },
  {
    key: "status",
    header: "状态",
    render: (row) => (
      <Badge variant={row.status === 1 ? "success" : "secondary"}>
        {row.status === 1 ? "已平账" : `待处理 ${row.status ?? "—"}`}
      </Badge>
    ),
  },
];

export default function PaymentChannelsPage() {
  const [detailId, setDetailId] = useState<number | null>(null);
  const [reconDateDraft, setReconDateDraft] = useState("");
  const [reconDate, setReconDate] = useState("");

  const detailQuery = useQuery({
    queryKey: ["ecommerce", "payment-channel-detail", detailId],
    queryFn: () => paymentConfigApi.channels.detail(detailId!),
    enabled: detailId !== null,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="电商配置"
        title="支付渠道与对账"
        description="渠道密钥只写不回显；对账按「日期 + 渠道」幂等覆盖，重复录入不会产生多行。"
      />

      <CrudPanel<ChannelConfig>
        title="支付渠道配置"
        description="接口返回体不含 appSecret / privateKey；更新时未填写的密钥保持原值。"
        queryKey="payment-channels"
        load={(page, size) => paymentConfigApi.channels.page({ page, size })}
        columns={channelColumns}
        rowKey={(row) => row.id}
        createLabel="新建渠道"
        fields={[
          { name: "channelName", label: "渠道名", required: true, placeholder: "ALIPAY" },
          { name: "channelType", label: "渠道类型", placeholder: "ALIPAY / WECHAT_PAY" },
          { name: "appId", label: "App ID" },
          { name: "appSecret", label: "App Secret" },
          { name: "merchantId", label: "商户号" },
          { name: "callbackUrl", label: "回调地址", wide: true },
          {
            name: "status",
            label: "状态",
            type: "select",
            defaultValue: "1",
            options: [
              { value: "1", label: "启用" },
              { value: "0", label: "停用" },
            ],
          },
        ]}
        onCreate={(payload) =>
          paymentConfigApi.channels.create(payload as Partial<ChannelConfig>)
        }
        onEdit={(row, payload) =>
          paymentConfigApi.channels.update(row.id, payload as Partial<ChannelConfig>)
        }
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
        onDelete={(row) => paymentConfigApi.channels.remove(row.id)}
        emptyHint="还没有渠道配置。"
      />

      <CrudPanel<Reconciliation>
        title="渠道对账"
        description="同一「日期 + 渠道」重复提交会覆盖上一版汇总。"
        queryKey="reconciliations"
        queryParams={{ reconDate }}
        load={(page, size) =>
          reconDate
            ? paymentConfigApi.reconciliations
                .byDate(reconDate)
                .then((rows) => ({
                  records: rows,
                  total: rows.length,
                  current: 1,
                  size: rows.length || size,
                }))
            : paymentConfigApi.reconciliations.page({ page, size })
        }
        columns={reconColumns}
        rowKey={(row) => row.id}
        createLabel="录入对账"
        fields={[
          {
            name: "reconDate",
            label: "对账日期",
            required: true,
            placeholder: "yyyy-MM-dd",
      },
          { name: "channel", label: "渠道", required: true, placeholder: "ALIPAY" },
          { name: "totalCount", label: "总笔数", type: "number" },
          { name: "totalAmount", label: "总金额", type: "number" },
          { name: "successCount", label: "成功笔数", type: "number" },
          { name: "successAmount", label: "成功金额", type: "number" },
          { name: "diffCount", label: "差异笔数", type: "number" },
          { name: "diffAmount", label: "差异金额", type: "number" },
        ]}
        onCreate={(payload) =>
          paymentConfigApi.reconciliations.save(payload as Partial<Reconciliation>)
        }
        onDelete={(row) => paymentConfigApi.reconciliations.remove(row.id)}
        toolbar={
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setReconDate(reconDateDraft.trim());
            }}
          >
            <Input
              className="h-8 w-40 text-xs"
              value={reconDateDraft}
              onChange={(event) => setReconDateDraft(event.target.value)}
              placeholder="对账日期 yyyy-MM-dd"
            />
            <Button size="sm" variant="outline" type="submit">
              按日期查
            </Button>
            {reconDate && (
              <Button
                size="sm"
                variant="ghost"
                type="button"
                onClick={() => {
                  setReconDateDraft("");
                  setReconDate("");
                }}
              >
                清除
              </Button>
            )}
          </form>
        }
        emptyHint="还没有对账记录。"
      />

      <Dialog
        open={detailId !== null}
        onOpenChange={(open) => !open && setDetailId(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>渠道配置详情</DialogTitle>
            <DialogDescription>
              接口不返回密钥：appSecret / privateKey / publicKey 只写不回显。
            </DialogDescription>
          </DialogHeader>

          {detailQuery.isLoading ? (
            <TableLoading className="p-0" rows={3} />
          ) : detailQuery.isError ? (
            <p className="text-destructive text-xs">
              加载失败：{toApiError(detailQuery.error).message}
            </p>
          ) : detailQuery.data ? (
            <dl className="grid gap-2 text-xs">
              <Row label="渠道名" value={detailQuery.data.channelName} />
              <Row label="渠道类型" value={detailQuery.data.channelType || "—"} />
              <Row label="App ID" value={detailQuery.data.appId || "—"} />
              <Row label="商户号" value={detailQuery.data.merchantId || "—"} />
              <Row
                label="回调地址"
                value={detailQuery.data.callbackUrl || "—"}
              />
              <Row
                label="状态"
                value={detailQuery.data.status === 1 ? "启用" : "停用"}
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border-secondary)] py-1.5 last:border-0">
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className="break-all text-right">{value}</dd>
    </div>
  );
}
