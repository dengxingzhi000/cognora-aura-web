"use client";

import { useTranslations } from "next-intl";
import { DollarSign, ShoppingCart, TriangleAlert, Truck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const recentOrders = [
  { orderNo: "ORD-20260604-001", status: "已完成", amount: 12500 },
  { orderNo: "ORD-20260604-002", status: "待发货", amount: 8300 },
  { orderNo: "ORD-20260604-003", status: "处理中", amount: 25600 },
  { orderNo: "ORD-20260604-004", status: "待审核", amount: 18200 },
];

const statusVariant: Record<
  string,
  "success" | "warning" | "info" | "secondary"
> = {
  已完成: "success",
  待发货: "warning",
  处理中: "info",
  待审核: "secondary",
};

export default function DashboardPage() {
  const t = useTranslations();

  const stats = [
    {
      title: t("dashboard.stats.todayOrders"),
      value: 128,
      icon: ShoppingCart,
    },
    {
      title: t("dashboard.stats.pendingShipments"),
      value: 36,
      icon: Truck,
    },
    {
      title: t("dashboard.stats.lowStock"),
      value: 12,
      icon: TriangleAlert,
      danger: true,
    },
    {
      title: t("dashboard.stats.monthlyRevenue"),
      value: 486500,
      icon: DollarSign,
      currency: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {t("dashboard.welcome")}, SCM Platform
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          今日经营概览与最近订单
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title}>
              <CardContent className="flex items-start justify-between gap-3 py-5">
                <div>
                  <p className="text-muted-foreground text-xs">{stat.title}</p>
                  <p
                    className={
                      "mt-1 text-2xl font-semibold tabular-nums" +
                      (stat.danger ? " text-[var(--color-error-text)]" : "")
                    }
                  >
                    {stat.currency ? "¥" : ""}
                    {stat.value.toLocaleString()}
                  </p>
                </div>
                <span className="bg-[var(--color-bg-sunken)] text-muted-foreground flex size-9 items-center justify-center rounded-lg">
                  <Icon className="size-4" />
                </span>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("dashboard.recentOrders")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>订单号</TableHead>
                <TableHead>状态</TableHead>
                <TableHead numeric>金额</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.map((order) => (
                <TableRow key={order.orderNo}>
                  <TableCell className="font-mono text-xs">{order.orderNo}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[order.status] ?? "secondary"}>
                      {order.status}
                    </Badge>
                  </TableCell>
                  <TableCell numeric>¥{order.amount.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
