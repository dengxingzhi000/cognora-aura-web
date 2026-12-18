"use client";

import { TableLoading } from "@/components/ui/table-shell";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { Textarea } from "@/components/ui/textarea";
import type { Bundle, BundleItem, TieredPricing } from "@/lib/api/contracts/ecommerce";
import { promotionAdvancedApi } from "@/lib/api/services/ecommerce";
import { toApiError } from "@/lib/api/envelope";
import CrudPanel, {
  type CrudColumn,
} from "@/features/ecommerce/components/crud-panel";
import { formatDateTime } from "@/features/ecommerce/lib/status";

const bundleColumns: CrudColumn<Bundle>[] = [
  {
    key: "bundleName",
    header: "套餐名称",
    render: (row) => <span className="font-medium">{row.bundleName || "—"}</span>,
  },
  { key: "bundleType", header: "套餐类型", render: (row) => row.bundleType || "—" },
  {
    key: "discount",
    header: "优惠",
    render: (row) => `${row.discountType || "—"} / ${row.discountValue ?? "—"}`,
  },
  { key: "minQuantity", header: "起订件数", render: (row) => row.minQuantity ?? "—" },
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

const pricingColumns: CrudColumn<TieredPricing>[] = [
  { key: "productId", header: "商品 ID", render: (row) => row.productId },
  { key: "activityId", header: "活动 ID", render: (row) => row.activityId ?? "—" },
  {
    key: "range",
    header: "数量区间",
    render: (row) => `${row.minQuantity} - ${row.maxQuantity ?? "∞"}`,
  },
  {
    key: "unitPrice",
    header: "单价",
    render: (row) => (row.unitPrice == null ? "—" : row.unitPrice.toFixed(2)),
  },
  {
    key: "discountRate",
    header: "折扣率",
    render: (row) => (row.discountRate == null ? "—" : row.discountRate.toFixed(2)),
  },
];

export default function PromotionProgramsPage() {
  const queryClient = useQueryClient();

  const [quoteProductId, setQuoteProductId] = useState("104");
  const [quoteQuantity, setQuoteQuantity] = useState("10");
  const [quoteResult, setQuoteResult] = useState<string>("");

  const [itemsTarget, setItemsTarget] = useState<Bundle | null>(null);
  const [itemsJson, setItemsJson] = useState("[]");

  const itemsQuery = useQuery({
    queryKey: ["ecommerce", "bundle-items", itemsTarget?.id],
    queryFn: () => promotionAdvancedApi.bundles.items(itemsTarget!.id),
    enabled: itemsTarget !== null,
  });

  const replaceItems = useMutation({
    mutationFn: () => {
      let items: Partial<BundleItem>[];
      try {
        items = JSON.parse(itemsJson || "[]");
      } catch {
        throw new Error("明细不是合法 JSON 数组");
      }
      if (!Array.isArray(items)) {
        throw new Error("明细必须是 JSON 数组");
      }
      return promotionAdvancedApi.bundles.replaceItems(itemsTarget!.id, items);
    },
    onSuccess: () => {
      toast.success("套餐明细已覆盖");
      void queryClient.invalidateQueries({
        queryKey: ["ecommerce", "bundle-items", itemsTarget?.id],
      });
      void queryClient.invalidateQueries({ queryKey: ["ecommerce", "bundles"] });
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const quote = async () => {
    try {
      const result = await promotionAdvancedApi.tieredPricing.quote({
        productId: Number(quoteProductId),
        quantity: Number(quoteQuantity),
      });
      setQuoteResult(JSON.stringify(result));
    } catch (error) {
      setQuoteResult(`试算失败：${toApiError(error).message}`);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="电商配置"
        title="套餐与阶梯价"
        description="组合套餐按整体折扣销售，阶梯价按购买件数给出单价或折扣率。"
      />

      <CrudPanel<Bundle>
        title="组合套餐"
        description="套餐明细在「明细」弹窗里整体覆盖；这里的表单先维护套餐主体。"
        queryKey="bundles"
        load={(page, size) => promotionAdvancedApi.bundles.page({ page, size })}
        columns={bundleColumns}
        rowKey={(row) => row.id}
        createLabel="新建套餐"
        fields={[
          { name: "bundleName", label: "套餐名称", required: true },
          { name: "bundleType", label: "套餐类型", placeholder: "如 FIXED_COMBO" },
          {
            name: "discountType",
            label: "优惠方式",
            type: "select",
            defaultValue: "AMOUNT_OFF",
            options: [
              { value: "AMOUNT_OFF", label: "直减金额" },
              { value: "PERCENT_OFF", label: "折扣比例" },
            ],
          },
          { name: "discountValue", label: "优惠值", type: "number" },
          { name: "minQuantity", label: "起订件数", type: "number", defaultValue: "2" },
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
          promotionAdvancedApi.bundles.create({
            bundle: payload as Partial<Bundle>,
            items: [],
          })
        }
        onEdit={(row, payload) =>
          promotionAdvancedApi.bundles.update(row.id, payload as Partial<Bundle>)
        }
        rowActions={(row) => (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => {
              setItemsJson("[]");
              setItemsTarget(row);
            }}
          >
            明细
          </Button>
        )}
        onDelete={(row) => promotionAdvancedApi.bundles.remove(row.id)}
        emptyHint="还没有套餐。"
      />

      <CrudPanel<TieredPricing>
        title="阶梯价"
        description="命中规则：取满足起订量的最大档位；未命中则回退到商品原价。"
        queryKey="tiered-pricing"
        load={(page, size) =>
          promotionAdvancedApi.tieredPricing.page({ page, size })
        }
        columns={pricingColumns}
        rowKey={(row) => row.id}
        createLabel="新建阶梯价"
        fields={[
          { name: "productId", label: "商品 ID", type: "number", required: true },
          { name: "activityId", label: "活动 ID", type: "number" },
          { name: "minQuantity", label: "起订数量", type: "number", required: true },
          { name: "maxQuantity", label: "截止数量", type: "number" },
          { name: "unitPrice", label: "阶梯单价", type: "number" },
          { name: "discountRate", label: "折扣率", type: "number", placeholder: "0.95" },
        ]}
        onCreate={(payload) =>
          promotionAdvancedApi.tieredPricing.create(
            payload as Partial<TieredPricing>
          )
        }
        onEdit={(row, payload) =>
          promotionAdvancedApi.tieredPricing.update(
            row.id,
            payload as Partial<TieredPricing>
          )
        }
        onDelete={(row) => promotionAdvancedApi.tieredPricing.remove(row.id)}
        toolbar={
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void quote();
            }}
          >
            <Input
              className="h-8 w-28 text-xs"
              value={quoteProductId}
              onChange={(event) => setQuoteProductId(event.target.value)}
              placeholder="商品 ID"
            />
            <Input
              className="h-8 w-24 text-xs"
              value={quoteQuantity}
              onChange={(event) => setQuoteQuantity(event.target.value)}
              placeholder="数量"
            />
            <Button size="sm" variant="outline" type="submit">
              试算
            </Button>
            {quoteResult && (
              <span className="text-muted-foreground truncate text-xs">
                {quoteResult}
              </span>
            )}
          </form>
        }
        emptyHint="还没有阶梯价配置。"
      />
      <Dialog
        open={itemsTarget !== null}
        onOpenChange={(open) => !open && setItemsTarget(null)}
      >
        <DialogContent className="max-h-[86vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>套餐明细</DialogTitle>
            <DialogDescription>
              套餐 {itemsTarget?.bundleName ?? "—"} 当前明细；提交会整体覆盖。
            </DialogDescription>
          </DialogHeader>

          {itemsQuery.isLoading ? (
            <TableLoading className="p-0" rows={3} />
          ) : itemsQuery.isError ? (
            <p className="text-destructive text-xs">
              加载失败：{toApiError(itemsQuery.error).message}
            </p>
          ) : (itemsQuery.data?.length ?? 0) === 0 ? (
            <p className="text-muted-foreground text-xs">该套餐还没有明细。</p>
          ) : (
            <ul className="space-y-1">
              {(itemsQuery.data ?? []).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border border-[var(--color-border-secondary)] px-3 py-2 text-xs"
                >
                  <span>
                    商品 {item.productId}
                    {item.skuId ? ` / SKU ${item.skuId}` : ""} × {item.quantity ?? 1}
                  </span>
                  <Badge variant={item.isRequired ? "secondary" : "outline"}>
                    {item.isRequired ? "必选" : "可选"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-1">
            <Label className="text-xs">覆盖明细（JSON 数组）</Label>
            <Textarea
              rows={5}
              value={itemsJson}
              onChange={(event) => setItemsJson(event.target.value)}
              placeholder='[{"productId":101,"skuId":201,"quantity":1,"isRequired":true}]'
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setItemsTarget(null)}>
              关闭
            </Button>
            <Button
              disabled={replaceItems.isPending}
              onClick={() => replaceItems.mutate()}
            >
              覆盖明细
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
