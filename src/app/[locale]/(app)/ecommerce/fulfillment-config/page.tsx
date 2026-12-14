"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import type {
  DropshipConfig,
  DropshipOrder,
  RoutingRule,
  ThreePlConfig,
  ThreePlOrder,
} from "@/lib/api/contracts/ecommerce";
import { fulfillmentConfigApi } from "@/lib/api/services/ecommerce";
import { toApiError } from "@/lib/api/envelope";
import CrudPanel, {
  type CrudColumn,
} from "@/features/ecommerce/components/crud-panel";
import { formatDateTime } from "@/features/ecommerce/lib/status";

const threePlColumns: CrudColumn<ThreePlConfig>[] = [
  {
    key: "providerName",
    header: "服务商",
    render: (row) => <span className="font-medium">{row.providerName}</span>,
  },
  { key: "providerType", header: "类型", render: (row) => row.providerType || "—" },
  { key: "apiUrl", header: "接口地址", render: (row) => row.apiUrl || "—" },
  {
    key: "services",
    header: "承接服务",
    render: (row) => row.supportedServices?.join(" / ") || "—",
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
];

const dropshipColumns: CrudColumn<DropshipConfig>[] = [
  { key: "supplierId", header: "供应商 ID", render: (row) => row.supplierId },
  { key: "productId", header: "商品 ID", render: (row) => row.productId },
  { key: "minQuantity", header: "起订量", render: (row) => row.minQuantity ?? "—" },
  { key: "leadTime", header: "时效(天)", render: (row) => row.leadTime ?? "—" },
  {
    key: "shippingMethod",
    header: "发货方式",
    render: (row) => row.shippingMethod || "—",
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
];

const threePlOrderColumns: CrudColumn<ThreePlOrder>[] = [
  {
    key: "fulfillmentNo",
    header: "履约单号",
    render: (row) => <span className="font-mono text-[11px]">{row.fulfillmentNo}</span>,
  },
  { key: "providerId", header: "服务商", render: (row) => row.providerId ?? "—" },
  {
    key: "providerOrderNo",
    header: "服务商单号",
    render: (row) => row.providerOrderNo || "—",
  },
  { key: "serviceType", header: "服务类型", render: (row) => row.serviceType || "—" },
  {
    key: "fee",
    header: "预估 / 实际",
    render: (row) =>
      `${row.estimatedFee ?? "—"} / ${row.actualFee ?? "—"}`,
  },
  { key: "status", header: "状态", render: (row) => String(row.status ?? "—") },
  {
    key: "createdAt",
    header: "创建时间",
    render: (row) => formatDateTime(row.createdAt),
  },
];

const dropshipOrderColumns: CrudColumn<DropshipOrder>[] = [
  {
    key: "fulfillmentNo",
    header: "履约单号",
    render: (row) => <span className="font-mono text-[11px]">{row.fulfillmentNo}</span>,
  },
  { key: "supplierId", header: "供应商", render: (row) => row.supplierId ?? "—" },
  {
    key: "supplierOrderNo",
    header: "供应商单号",
    render: (row) => row.supplierOrderNo || "—",
  },
  { key: "status", header: "状态", render: (row) => String(row.status ?? "—") },
  {
    key: "createdAt",
    header: "创建时间",
    render: (row) => formatDateTime(row.createdAt),
  },
];

const routingColumns: CrudColumn<RoutingRule>[] = [
  {
    key: "ruleName",
    header: "规则名称",
    render: (row) => <span className="font-medium">{row.ruleName || "—"}</span>,
  },
  { key: "ruleType", header: "类型", render: (row) => row.ruleType || "—" },
  {
    key: "conditions",
    header: "条件",
    render: (row) => (
      <span className="text-muted-foreground line-clamp-1 text-[11px]">
        {row.conditionsJson ? JSON.stringify(row.conditionsJson) : "—"}
      </span>
    ),
  },
  { key: "priority", header: "优先级", render: (row) => row.priority ?? 0 },
  { key: "warehouseId", header: "目标仓", render: (row) => row.warehouseId ?? "—" },
  {
    key: "status",
    header: "状态",
    render: (row) => (
      <Badge variant={row.status === 1 ? "success" : "secondary"}>
        {row.status === 1 ? "生效" : "停用"}
      </Badge>
    ),
  },
  {
    key: "createdAt",
    header: "创建时间",
    render: (row) => formatDateTime(row.createdAt),
  },
];

export default function FulfillmentConfigPage() {
  const [resolveContext, setResolveContext] = useState('{"province": "北京市"}');
  const [resolveResult, setResolveResult] = useState("");

  const resolveRoute = async () => {
    let context: Record<string, unknown> = {};
    try {
      context = resolveContext.trim() ? JSON.parse(resolveContext) : {};
    } catch {
      setResolveResult("上下文不是合法 JSON");
      return;
    }
    try {
      const result = await fulfillmentConfigApi.routingRules.resolve(context);
      setResolveResult(`命中仓库：${result.warehouseId ?? "无匹配规则"}`);
    } catch (error) {
      setResolveResult(`试算失败：${toApiError(error).message}`);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="电商配置"
        title="履约配置"
        description="3PL 服务商、供应商直发（代销）与仓库路由规则；凭据只写不回显。"
      />

      <CrudPanel<ThreePlConfig>
        title="三方物流（3PL）"
        description="登记服务商接口地址与承接的服务类型（STORAGE / PICK_PACK / DELIVERY）。"
        queryKey="three-pl"
        load={(page, size) =>
          fulfillmentConfigApi.threePl.pageConfigs({ page, size })
        }
        columns={threePlColumns}
        rowKey={(row) => row.id}
        createLabel="新建 3PL"
        fields={[
          { name: "providerName", label: "服务商名称", required: true },
          { name: "providerType", label: "服务商类型", placeholder: "如 SF_3PL" },
          { name: "apiUrl", label: "接口地址" },
          { name: "apiKey", label: "API Key" },
          { name: "apiSecret", label: "API Secret" },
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
          fulfillmentConfigApi.threePl.createConfig(
            payload as Partial<ThreePlConfig>
          )
        }
        onEdit={(row, payload) =>
          fulfillmentConfigApi.threePl.updateConfig(
            row.id,
            payload as Partial<ThreePlConfig>
          )
        }
        onDelete={(row) => fulfillmentConfigApi.threePl.removeConfig(row.id)}
        emptyHint="还没有 3PL 配置。"
      />

      <CrudPanel<ThreePlOrder>
        title="3PL 委托单"
        description="履约单委托给 3PL 服务商后的对应单；同履约单同服务商重复登记会幂等返回。"
        queryKey="three-pl-orders"
        load={(page, size) =>
          fulfillmentConfigApi.threePl.pageOrders({ page, size })
        }
        columns={threePlOrderColumns}
        rowKey={(row) => row.id}
        createLabel="登记委托单"
        fields={[
          { name: "fulfillmentNo", label: "履约单号", required: true },
          { name: "providerId", label: "服务商 ID", type: "number" },
          { name: "providerOrderNo", label: "服务商单号" },
          { name: "serviceType", label: "服务类型", placeholder: "DELIVERY" },
          { name: "estimatedFee", label: "预估费用", type: "number" },
          { name: "actualFee", label: "实际费用", type: "number" },
          {
            name: "status",
            label: "状态",
            type: "select",
            options: [
              { value: "1", label: "已登记" },
              { value: "2", label: "服务商处理中" },
              { value: "3", label: "已完成" },
              { value: "4", label: "已取消" },
            ],
          },
        ]}
        onCreate={(payload) =>
          fulfillmentConfigApi.threePl.createOrder(payload as Partial<ThreePlOrder>)
        }
        onEdit={(row, payload) =>
          fulfillmentConfigApi.threePl.updateOrder(
            row.id,
            payload as Partial<ThreePlOrder>
          )
        }
        onDelete={(row) => fulfillmentConfigApi.threePl.removeOrder(row.id)}
        emptyHint="还没有 3PL 委托单。"
      />

      <CrudPanel<DropshipConfig>
        title="代销直发"
        description="供应商直接发货的商品配置：起订量、时效与发货方式。"
        queryKey="dropship"
        load={(page, size) =>
          fulfillmentConfigApi.dropship.pageConfigs({ page, size })
        }
        columns={dropshipColumns}
        rowKey={(row) => row.id}
        createLabel="新建代销配置"
        fields={[
          { name: "supplierId", label: "供应商 ID", type: "number", required: true },
          { name: "productId", label: "商品 ID", type: "number", required: true },
          { name: "minQuantity", label: "起订量", type: "number" },
          { name: "leadTime", label: "时效(天)", type: "number" },
          { name: "shippingMethod", label: "发货方式", placeholder: "如 ZTO" },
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
          fulfillmentConfigApi.dropship.createConfig(
            payload as Partial<DropshipConfig>
          )
        }
        onEdit={(row, payload) =>
          fulfillmentConfigApi.dropship.updateConfig(
            row.id,
            payload as Partial<DropshipConfig>
          )
        }
        onDelete={(row) => fulfillmentConfigApi.dropship.removeConfig(row.id)}
        emptyHint="还没有代销配置。"
      />

      <CrudPanel<DropshipOrder>
        title="代销委托单"
        description="履约单转给供应商直发后的对应单；同履约单同供应商重复登记会幂等返回。"
        queryKey="dropship-orders"
        load={(page, size) =>
          fulfillmentConfigApi.dropship.pageOrders({ page, size })
        }
        columns={dropshipOrderColumns}
        rowKey={(row) => row.id}
        createLabel="登记代销委托"
        fields={[
          { name: "fulfillmentNo", label: "履约单号", required: true },
          { name: "supplierId", label: "供应商 ID", type: "number" },
          { name: "supplierOrderNo", label: "供应商单号" },
          {
            name: "status",
            label: "状态",
            type: "select",
            options: [
              { value: "1", label: "已登记" },
              { value: "2", label: "供应商已接单" },
              { value: "3", label: "已发货" },
              { value: "4", label: "已取消" },
            ],
          },
        ]}
        onCreate={(payload) =>
          fulfillmentConfigApi.dropship.createOrder(payload as Partial<DropshipOrder>)
        }
        onEdit={(row, payload) =>
          fulfillmentConfigApi.dropship.updateOrder(
            row.id,
            payload as Partial<DropshipOrder>
          )
        }
        onDelete={(row) => fulfillmentConfigApi.dropship.removeOrder(row.id)}
        emptyHint="还没有代销委托单。"
      />

      <CrudPanel<RoutingRule>
        title="仓库路由规则"
        description="按优先级升序取第一条有目标仓的生效规则；条件表达式求值尚未接入。"
        queryKey="routing-rules"
        load={(page, size) =>
          fulfillmentConfigApi.routingRules.page({ page, size })
        }
        columns={routingColumns}
        rowKey={(row) => row.id}
        createLabel="新建规则"
        fields={[
          { name: "ruleName", label: "规则名称" },
          { name: "ruleType", label: "规则类型", placeholder: "REGION / WEIGHT" },
          {
            name: "conditionsJson",
            label: "条件 JSON",
            type: "json",
            wide: true,
            defaultValue: '{"province": ["北京市"]}',
          },
          { name: "priority", label: "优先级", type: "number", defaultValue: "10" },
          { name: "warehouseId", label: "目标仓 ID", type: "number" },
          {
            name: "status",
            label: "状态",
            type: "select",
            defaultValue: "1",
            options: [
              { value: "1", label: "生效" },
              { value: "0", label: "停用" },
            ],
          },
        ]}
        onCreate={(payload) =>
          fulfillmentConfigApi.routingRules.create(payload as Partial<RoutingRule>)
        }
        onEdit={(row, payload) =>
          fulfillmentConfigApi.routingRules.update(
            row.id,
            payload as Partial<RoutingRule>
          )
        }
        onDelete={(row) => fulfillmentConfigApi.routingRules.remove(row.id)}
        toolbar={
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void resolveRoute();
            }}
          >
            <Input
              className="h-8 w-64 text-xs"
              value={resolveContext}
              onChange={(event) => setResolveContext(event.target.value)}
              placeholder='上下文 JSON，如 {"province": "北京市"}'
            />
            <Button size="sm" variant="outline" type="submit">
              路由试算
            </Button>
            {resolveResult && (
              <span className="text-muted-foreground text-[11px]">
                {resolveResult}
              </span>
            )}
          </form>
        }
        emptyHint="还没有路由规则。"
      />
    </div>
  );
}
