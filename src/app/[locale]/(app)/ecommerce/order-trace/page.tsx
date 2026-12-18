"use client";

import { TableLoading } from "@/components/ui/table-shell";
import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableEmpty, TablePanel, TableToolbar } from "@/components/ui/table-shell";
import type {
  OcOrderEvent,
  OcOrderLogistics,
  OcOrderPaymentRecord,
  OcOrderSplit,
  OcOrderStateHistory,
} from "@/lib/api/contracts/ecommerce";
import { orderSubResourceApi } from "@/lib/api/services/ecommerce";
import { toApiError } from "@/lib/api/envelope";
import { formatDateTime } from "@/features/ecommerce/lib/status";

const STATE_FORM = { fromState: "", toState: "", operator: "", reason: "" };
const PAYMENT_FORM = { paymentNo: "", paymentMethod: "ALIPAY", amount: "" };
const LOGISTICS_FORM = { logisticsNo: "", carrier: "SF", trackingNo: "" };
const EVENT_FORM = { eventType: "", data: "{}" };
const SPLIT_FORM = { childOrderNo: "", splitType: "", splitReason: "" };

export default function OrderTracePage() {
  const queryClient = useQueryClient();
  const [orderNoDraft, setOrderNoDraft] = useState("OC-2026-2001");
  const [orderNo, setOrderNo] = useState("OC-2026-2001");

  const [stateForm, setStateForm] = useState(STATE_FORM);
  const [paymentForm, setPaymentForm] = useState(PAYMENT_FORM);
  const [logisticsForm, setLogisticsForm] = useState(LOGISTICS_FORM);
  const [eventForm, setEventForm] = useState(EVENT_FORM);
  const [splitForm, setSplitForm] = useState(SPLIT_FORM);

  const enabled = orderNo.length > 0;
  const key = ["ecommerce", "order-trace", orderNo];

  const payments = useQuery({
    queryKey: [...key, "payments"],
    queryFn: () => orderSubResourceApi.payments.list(orderNo),
    enabled,
  });
  const logistics = useQuery({
    queryKey: [...key, "logistics"],
    queryFn: () => orderSubResourceApi.logistics.list(orderNo),
    enabled,
  });
  const history = useQuery({
    queryKey: [...key, "history"],
    queryFn: () => orderSubResourceApi.history.list(orderNo),
    enabled,
  });
  const events = useQuery({
    queryKey: [...key, "events"],
    queryFn: () => orderSubResourceApi.events.list(orderNo),
    enabled,
  });
  const splits = useQuery({
    queryKey: [...key, "splits"],
    queryFn: () => orderSubResourceApi.splits.list(orderNo),
    enabled,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: key });

  const recordPayment = useMutation({
    mutationFn: () =>
      orderSubResourceApi.payments.record(orderNo, {
        paymentNo: paymentForm.paymentNo.trim(),
        paymentMethod: paymentForm.paymentMethod.trim() || undefined,
        amount: paymentForm.amount.trim() ? Number(paymentForm.amount) : undefined,
        status: 2,
        paidAt: new Date().toISOString(),
      }),
    onSuccess: () => {
      toast.success("支付记录已登记");
      setPaymentForm(PAYMENT_FORM);
      invalidate();
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const recordLogistics = useMutation({
    mutationFn: () =>
      orderSubResourceApi.logistics.record(orderNo, {
        logisticsNo: logisticsForm.logisticsNo.trim() || undefined,
        carrier: logisticsForm.carrier.trim() || undefined,
        trackingNo: logisticsForm.trackingNo.trim() || undefined,
        status: 2,
        shippedAt: new Date().toISOString(),
      }),
    onSuccess: () => {
      toast.success("运单已登记");
      setLogisticsForm(LOGISTICS_FORM);
      invalidate();
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const appendState = useMutation({
    mutationFn: () =>
      orderSubResourceApi.history.append(orderNo, {
        fromState: stateForm.fromState.trim() || undefined,
        toState: stateForm.toState.trim(),
        operator: stateForm.operator.trim() || undefined,
        reason: stateForm.reason.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("状态流转已追加");
      setStateForm(STATE_FORM);
      invalidate();
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const appendEvent = useMutation({
    mutationFn: () => {
      let data: Record<string, unknown> | undefined;
      try {
        data = eventForm.data.trim() ? JSON.parse(eventForm.data) : undefined;
      } catch {
        throw new Error("事件数据不是合法 JSON");
      }
      return orderSubResourceApi.events.append(orderNo, {
        eventType: eventForm.eventType.trim(),
        data,
      });
    },
    onSuccess: () => {
      toast.success("事件已追加");
      setEventForm(EVENT_FORM);
      invalidate();
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const createSplit = useMutation({
    mutationFn: () =>
      orderSubResourceApi.splits.create(orderNo, {
        childOrderNo: splitForm.childOrderNo.trim(),
        splitType: splitForm.splitType.trim() || undefined,
        splitReason: splitForm.splitReason.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("拆单关系已登记");
      setSplitForm(SPLIT_FORM);
      invalidate();
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="电商配置"
        title="订单轨迹"
        description="按订单号查看支付记录、运单、状态流转、事件与拆单，并可直接追加状态/事件/拆单。"
      />

      <TablePanel>
        <TableToolbar>
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setOrderNo(orderNoDraft.trim());
            }}
          >
            <Input
              className="h-8 w-56 text-xs"
              value={orderNoDraft}
              onChange={(event) => setOrderNoDraft(event.target.value)}
              placeholder="订单号，如 OC-2026-2001"
            />
            <Button type="submit" size="sm" variant="outline">
              <Search />
              查询
            </Button>
          </form>
          <span className="text-muted-foreground text-xs">
            当前订单：{orderNo || "—"}
          </span>
        </TableToolbar>

        <div className="space-y-5 p-4">
          <Section
            title="支付记录"
            loading={payments.isLoading}
            error={payments.isError ? toApiError(payments.error).message : ""}
            count={payments.data?.length ?? 0}
          >
            <SimpleTable
              head={["支付单号", "方式", "金额", "状态", "支付时间"]}
              rows={(payments.data ?? []).map((row: OcOrderPaymentRecord) => [
                row.paymentNo || "—",
                row.paymentMethod || "—",
                (row.amount ?? 0).toFixed(2),
                String(row.status ?? "—"),
                formatDateTime(row.paidAt),
              ])}
            />
            <div className="mt-3 grid gap-2 sm:grid-cols-4">
              <Input
                className="h-8 text-xs"
                placeholder="支付单号（必填）"
                value={paymentForm.paymentNo}
                onChange={(event) =>
                  setPaymentForm((prev) => ({
                    ...prev,
                    paymentNo: event.target.value,
                  }))
                }
              />
              <Input
                className="h-8 text-xs"
                placeholder="支付方式"
                value={paymentForm.paymentMethod}
                onChange={(event) =>
                  setPaymentForm((prev) => ({
                    ...prev,
                    paymentMethod: event.target.value,
                  }))
                }
              />
              <Input
                className="h-8 text-xs"
                placeholder="金额"
                value={paymentForm.amount}
                onChange={(event) =>
                  setPaymentForm((prev) => ({ ...prev, amount: event.target.value }))
                }
              />
              <Button
                size="sm"
                disabled={recordPayment.isPending || !paymentForm.paymentNo.trim()}
                onClick={() => recordPayment.mutate()}
              >
                登记支付记录
              </Button>
            </div>
          </Section>

          <Section
            title="运单"
            loading={logistics.isLoading}
            error={logistics.isError ? toApiError(logistics.error).message : ""}
            count={logistics.data?.length ?? 0}
          >
            <SimpleTable
              head={["运单号", "承运商", "状态", "发货", "签收"]}
              rows={(logistics.data ?? []).map((row: OcOrderLogistics) => [
                row.logisticsNo || "—",
                row.carrier || "—",
                String(row.status ?? "—"),
                formatDateTime(row.shippedAt),
                formatDateTime(row.deliveredAt),
              ])}
            />
            <div className="mt-3 grid gap-2 sm:grid-cols-4">
              <Input
                className="h-8 text-xs"
                placeholder="运单号"
                value={logisticsForm.logisticsNo}
                onChange={(event) =>
                  setLogisticsForm((prev) => ({
                    ...prev,
                    logisticsNo: event.target.value,
                  }))
                }
              />
              <Input
                className="h-8 text-xs"
                placeholder="承运商"
                value={logisticsForm.carrier}
                onChange={(event) =>
                  setLogisticsForm((prev) => ({
                    ...prev,
                    carrier: event.target.value,
                  }))
                }
              />
              <Input
                className="h-8 text-xs"
                placeholder="物流单号"
                value={logisticsForm.trackingNo}
                onChange={(event) =>
                  setLogisticsForm((prev) => ({
                    ...prev,
                    trackingNo: event.target.value,
                  }))
                }
              />
              <Button
                size="sm"
                disabled={recordLogistics.isPending}
                onClick={() => recordLogistics.mutate()}
              >
                登记运单
              </Button>
            </div>
          </Section>

          <Section
            title="状态流转"
            loading={history.isLoading}
            error={history.isError ? toApiError(history.error).message : ""}
            count={history.data?.length ?? 0}
          >
            <SimpleTable
              head={["从", "到", "操作人", "原因", "时间"]}
              rows={(history.data ?? []).map((row: OcOrderStateHistory) => [
                row.fromState || "—",
                row.toState,
                row.operator || "—",
                row.reason || "—",
                formatDateTime(row.createdAt),
              ])}
            />
            <div className="mt-3 grid gap-2 sm:grid-cols-5">
              <Input
                className="h-8 text-xs"
                placeholder="fromState"
                value={stateForm.fromState}
                onChange={(event) =>
                  setStateForm((prev) => ({
                    ...prev,
                    fromState: event.target.value,
                  }))
                }
              />
              <Input
                className="h-8 text-xs"
                placeholder="toState（必填）"
                value={stateForm.toState}
                onChange={(event) =>
                  setStateForm((prev) => ({
                    ...prev,
                    toState: event.target.value,
                  }))
                }
              />
              <Input
                className="h-8 text-xs"
                placeholder="操作人"
                value={stateForm.operator}
                onChange={(event) =>
                  setStateForm((prev) => ({
                    ...prev,
                    operator: event.target.value,
                  }))
                }
              />
              <Input
                className="h-8 text-xs"
                placeholder="原因"
                value={stateForm.reason}
                onChange={(event) =>
                  setStateForm((prev) => ({
                    ...prev,
                    reason: event.target.value,
                  }))
                }
              />
              <Button
                size="sm"
                disabled={appendState.isPending || !stateForm.toState.trim()}
                onClick={() => appendState.mutate()}
              >
                追加流转
              </Button>
            </div>
          </Section>

          <Section
            title="事件"
            loading={events.isLoading}
            error={events.isError ? toApiError(events.error).message : ""}
            count={events.data?.length ?? 0}
          >
            <SimpleTable
              head={["版本", "事件类型", "事件 ID", "时间"]}
              rows={(events.data ?? []).map((row: OcOrderEvent) => [
                String(row.version ?? "—"),
                row.eventType,
                row.eventId,
                formatDateTime(row.createdAt),
              ])}
            />
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <Input
                className="h-8 text-xs"
                placeholder="eventType（必填）"
                value={eventForm.eventType}
                onChange={(event) =>
                  setEventForm((prev) => ({
                    ...prev,
                    eventType: event.target.value,
                  }))
                }
              />
              <Input
                className="h-8 text-xs"
                placeholder='data JSON，如 {"note":"手工补录"}'
                value={eventForm.data}
                onChange={(event) =>
                  setEventForm((prev) => ({ ...prev, data: event.target.value }))
                }
              />
              <Button
                size="sm"
                disabled={appendEvent.isPending || !eventForm.eventType.trim()}
                onClick={() => appendEvent.mutate()}
              >
                追加事件
              </Button>
            </div>
          </Section>

          <Section
            title="拆单"
            loading={splits.isLoading}
            error={splits.isError ? toApiError(splits.error).message : ""}
            count={splits.data?.length ?? 0}
          >
            <SimpleTable
              head={["子单号", "类型", "原因", "时间"]}
              rows={(splits.data ?? []).map((row: OcOrderSplit) => [
                row.childOrderNo,
                row.splitType || "—",
                row.splitReason || "—",
                formatDateTime(row.createdAt),
              ])}
            />
            <div className="mt-3 grid gap-2 sm:grid-cols-4">
              <Input
                className="h-8 text-xs"
                placeholder="childOrderNo（必填）"
                value={splitForm.childOrderNo}
                onChange={(event) =>
                  setSplitForm((prev) => ({
                    ...prev,
                    childOrderNo: event.target.value,
                  }))
                }
              />
              <Input
                className="h-8 text-xs"
                placeholder="splitType"
                value={splitForm.splitType}
                onChange={(event) =>
                  setSplitForm((prev) => ({
                    ...prev,
                    splitType: event.target.value,
                  }))
                }
              />
              <Input
                className="h-8 text-xs"
                placeholder="拆单原因"
                value={splitForm.splitReason}
                onChange={(event) =>
                  setSplitForm((prev) => ({
                    ...prev,
                    splitReason: event.target.value,
                  }))
                }
              />
              <Button
                size="sm"
                disabled={createSplit.isPending || !splitForm.childOrderNo.trim()}
                onClick={() => createSplit.mutate()}
              >
                登记拆单
              </Button>
            </div>
          </Section>
        </div>
      </TablePanel>
    </div>
  );
}

function Section({
  title,
  loading,
  error,
  count,
  children,
}: {
  title: string;
  loading: boolean;
  error: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2">
        <Label className="text-sm font-semibold">{title}</Label>
        <Badge variant="secondary">{count}</Badge>
      </div>
      {loading ? (
        <TableLoading className="p-0" rows={3} />
      ) : error ? (
        <p className="text-destructive text-xs">加载失败：{error}</p>
      ) : count === 0 ? (
        <TableEmpty className="py-6 text-xs">暂无记录</TableEmpty>
      ) : (
        children
      )}
    </section>
  );
}

function SimpleTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {head.map((title) => (
            <TableHead key={title}>{title}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, index) => (
          <TableRow key={`${row[0]}-${index}`}>
            {row.map((cell, cellIndex) => (
              <TableCell key={`${cellIndex}-${cell}`} className="text-xs">
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
