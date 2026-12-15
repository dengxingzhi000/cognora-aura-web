"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { z } from "zod";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  TableEmpty,
  TableLoading,
  TablePanel,
  TablePagination,
  TableToolbar,
  TableToolbarEnd,
} from "@/components/ui/table-shell";
import { toast } from "@/lib/toast";
import { usePermission } from "@/hooks/use-permission";
import {
  useCreateMetric,
  useDeleteMetric,
  useMetricList,
  useUpdateMetric,
} from "../hooks";
import { buildMetricInput, resolveErrorMessage } from "../lib/metadata";
import type { MetricDefinition } from "../types";

const PAGE_SIZE = 20;

const METRIC_TYPE_OPTIONS = [
  { value: "BASE", label: "原子指标" },
  { value: "DERIVED", label: "派生指标" },
  { value: "COMPOSITE", label: "复合指标" },
];

const METRIC_DATA_TYPE_OPTIONS = ["DECIMAL", "BIGINT", "DOUBLE", "INT", "STRING"].map(
  (value) => ({ value, label: value })
);

const AGG_FUNC_OPTIONS = [
  "SUM",
  "AVG",
  "COUNT",
  "MAX",
  "MIN",
  "COUNT_DISTINCT",
  "NONE",
].map((value) => ({ value, label: value }));

const METRIC_TYPE_LABELS: Record<string, string> = {
  BASE: "原子",
  DERIVED: "派生",
  COMPOSITE: "复合",
};

const metricSchema = z
  .object({
    metricCode: z
      .string()
      .min(1, "请输入指标编码")
      .regex(/^[a-z0-9_]+$/, "仅支持小写字母、数字和下划线"),
    metricName: z.string().min(1, "请输入指标名称"),
    metricType: z.enum(["BASE", "DERIVED", "COMPOSITE"]),
    dataType: z.enum(["DECIMAL", "BIGINT", "DOUBLE", "INT", "STRING"]),
    aggFunc: z.string().optional(),
    unit: z.string().optional(),
    expr: z.string().optional(),
    format: z.string().optional(),
    sortOrder: z.string().optional(),
    visible: z.enum(["true", "false"]),
    status: z.enum(["1", "0"]),
    description: z.string().optional(),
    remark: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (
      (values.metricType === "DERIVED" || values.metricType === "COMPOSITE") &&
      !values.expr?.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["expr"],
        message: "派生/复合指标必须填写表达式",
      });
    }
  });

type MetricFormValues = z.infer<typeof metricSchema>;

const blankValues: MetricFormValues = {
  metricCode: "",
  metricName: "",
  metricType: "BASE",
  dataType: "DECIMAL",
  aggFunc: "SUM",
  unit: "",
  expr: "",
  format: "",
  sortOrder: "0",
  visible: "true",
  status: "1",
  description: "",
  remark: "",
};

function toFormValues(metric: MetricDefinition): MetricFormValues {
  return {
    metricCode: metric.metricCode,
    metricName: metric.metricName,
    metricType: (metric.metricType as MetricFormValues["metricType"]) ?? "BASE",
    dataType: (metric.dataType as MetricFormValues["dataType"]) ?? "DECIMAL",
    aggFunc: metric.aggFunc ?? "",
    unit: metric.unit ?? "",
    expr: metric.expr ?? "",
    format: metric.format ?? "",
    sortOrder: String(metric.sortOrder ?? 0),
    visible: metric.visible === false ? "false" : "true",
    status: metric.status === 0 ? "0" : "1",
    description: metric.description ?? "",
    remark: metric.remark ?? "",
  };
}

export default function MetricManager() {
  const { hasPermission } = usePermission();
  const canCreate = hasPermission("analytics:metadata:create-metric");
  const canUpdate = hasPermission("analytics:metadata:update-metric");
  const canDelete = hasPermission("analytics:metadata:delete-metric");

  const [page, setPage] = useState(1);
  const [keywordDraft, setKeywordDraft] = useState("");
  const [keyword, setKeyword] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMetric, setEditingMetric] = useState<MetricDefinition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MetricDefinition | null>(null);

  const form = useForm<MetricFormValues>({
    resolver: zodResolver(metricSchema),
    defaultValues: blankValues,
    mode: "onBlur",
  });
  const metricType = form.watch("metricType");

  const { data, isLoading } = useMetricList({ page, size: PAGE_SIZE, keyword });
  const createMetric = useCreateMetric();
  const updateMetric = useUpdateMetric();
  const deleteMetric = useDeleteMetric();

  const rows = data?.records ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, data?.pages ?? 1);
  const isPending = createMetric.isPending || updateMetric.isPending;

  const applySearch = () => {
    setPage(1);
    setKeyword(keywordDraft.trim());
  };

  const openCreate = () => {
    setEditingMetric(null);
    form.reset(blankValues);
    setDialogOpen(true);
  };

  const openEdit = (metric: MetricDefinition) => {
    setEditingMetric(metric);
    form.reset(toFormValues(metric));
    setDialogOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const input = buildMetricInput({
      metricCode: values.metricCode,
      metricName: values.metricName,
      metricType: values.metricType,
      dataType: values.dataType,
      aggFunc: values.aggFunc,
      unit: values.unit,
      expr: values.expr,
      format: values.format,
      sortOrder: Number(values.sortOrder) || 0,
      visible: values.visible === "true",
      status: Number(values.status),
      description: values.description,
      remark: values.remark,
    });

    try {
      if (editingMetric) {
        await updateMetric.mutateAsync({ id: editingMetric.id, data: input });
        toast.success("指标已更新");
      } else {
        await createMetric.mutateAsync(input);
        toast.success("指标已创建");
      }
      setDialogOpen(false);
      setEditingMetric(null);
    } catch (error) {
      toast.error(resolveErrorMessage(error, "保存指标失败"));
    }
  });

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMetric.mutateAsync(deleteTarget.id);
      toast.success("指标已删除");
    } catch (error) {
      toast.error(resolveErrorMessage(error, "删除指标失败"));
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-4">
      <TablePanel>
        <TableToolbar>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              applySearch();
            }}
            className="flex items-center gap-2"
          >
            <Input
              placeholder="搜索指标编码或名称"
              className="h-8 w-64 text-xs"
              value={keywordDraft}
              onChange={(event) => setKeywordDraft(event.target.value)}
            />
            <Button type="submit" variant="outline" size="icon" className="size-8" aria-label="搜索">
              <Search />
            </Button>
          </form>
          <TableToolbarEnd>
            <span className="text-muted-foreground text-xs">共 {total} 个指标</span>
            <Button size="sm" disabled={!canCreate} onClick={openCreate}>
              <Plus />
              新建指标
            </Button>
          </TableToolbarEnd>
        </TableToolbar>

        {isLoading ? (
          <TableLoading />
        ) : rows.length === 0 ? (
          <TableEmpty>暂无指标</TableEmpty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[200px]">指标</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>聚合</TableHead>
                <TableHead>表达式</TableHead>
                <TableHead className="text-center">状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((metric) => (
                <TableRow key={metric.id}>
                  <TableCell>
                    <div className="font-semibold">{metric.metricName}</div>
                    <div className="text-muted-foreground mt-0.5 font-mono text-xs">
                      {metric.metricCode}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {METRIC_TYPE_LABELS[metric.metricType] ?? metric.metricType}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs">{metric.aggFunc || "-"}</div>
                    <div className="text-muted-foreground text-xs">{metric.dataType}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-[260px] truncate font-mono text-xs">
                    {metric.expr || "-"}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant={
                        metric.status !== 0 && metric.visible !== false
                          ? "success"
                          : "destructive"
                      }
                    >
                      {metric.status !== 0 && metric.visible !== false ? "启用" : "禁用"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="编辑指标"
                        disabled={!canUpdate}
                        onClick={() => openEdit(metric)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="删除指标"
                        className="text-destructive hover:text-destructive"
                        disabled={!canDelete}
                        onClick={() => setDeleteTarget(metric)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <TablePagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          pageCount={pageCount}
          onPageChange={setPage}
        />
      </TablePanel>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingMetric ? "编辑指标" : "新建指标"}</DialogTitle>
            <DialogDescription>
              指标编码创建后不可修改；派生与复合指标用已注册指标编码组合表达式。
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="metricCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>指标编码</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="例如 gmv"
                          disabled={Boolean(editingMetric)}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="metricName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>指标名称</FormLabel>
                      <FormControl>
                        <Input placeholder="例如 成交额" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="metricType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>指标类型</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="选择类型" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {METRIC_TYPE_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dataType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>数据类型</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="选择类型" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {METRIC_DATA_TYPE_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="aggFunc"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>聚合函数</FormLabel>
                      <FormControl>
                        <Combobox
                          options={AGG_FUNC_OPTIONS}
                          value={field.value}
                          onValueChange={field.onChange}
                          placeholder="选择聚合函数"
                          allowClear
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="unit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>单位</FormLabel>
                      <FormControl>
                        <Input placeholder="例如 元、单" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="expr"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>表达式</FormLabel>
                    <FormControl>
                      <Textarea rows={2} placeholder="例如 sum(pay_amount)" {...field} />
                    </FormControl>
                    <FormDescription>
                      派生或复合指标用已注册指标编码组合，例如 gmv / order_count。
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="format"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>展示格式</FormLabel>
                      <FormControl>
                        <Input placeholder="例如 #,##0.00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="sortOrder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>排序</FormLabel>
                      <FormControl>
                        <Input type="number" min={0} max={9999} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="visible"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>是否可见</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="可见性" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="true">可见</SelectItem>
                          <SelectItem value="false">隐藏</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>状态</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="状态" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="1">启用</SelectItem>
                          <SelectItem value="0">禁用</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>描述</FormLabel>
                      <FormControl>
                        <Textarea rows={2} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="remark"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>备注</FormLabel>
                      <FormControl>
                        <Textarea rows={2} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  取消
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "保存中…" : "保存"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确定删除该指标？</AlertDialogTitle>
            <AlertDialogDescription>
              删除后引用它的数据集字段会失效，此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-[var(--color-error-hover)] text-white"
              onClick={confirmDelete}
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
