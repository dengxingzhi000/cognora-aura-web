"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Pencil, Plus, Search, TableProperties, Trash2 } from "lucide-react";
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
  useCreateDataset,
  useDatasetList,
  useDeleteDataset,
  useUpdateDataset,
} from "../hooks";
import { buildDatasetInput, resolveErrorMessage } from "../lib/metadata";
import type { DatasetDefinition } from "../types";
import DatasetFieldManager from "./dataset-field-manager";

const PAGE_SIZE = 20;

const DATASET_TYPE_OPTIONS = [
  { value: "WIDE_TABLE", label: "宽表" },
  { value: "VIEW", label: "视图" },
  { value: "API", label: "API" },
  { value: "CUSTOM", label: "自定义" },
];

const SOURCE_TYPE_OPTIONS = [
  { value: "CLICKHOUSE", label: "ClickHouse" },
  { value: "POSTGRES", label: "PostgreSQL" },
  { value: "MYSQL", label: "MySQL" },
  { value: "API", label: "API" },
];

const datasetSchema = z
  .object({
    datasetCode: z
      .string()
      .min(1, "请输入数据集编码")
      .regex(/^[a-z0-9_]+$/, "仅支持小写字母、数字和下划线"),
    datasetName: z.string().min(1, "请输入数据集名称"),
    datasetType: z.enum(["WIDE_TABLE", "VIEW", "API", "CUSTOM"]),
    sourceType: z.enum(["CLICKHOUSE", "POSTGRES", "MYSQL", "API"]),
    sourceTable: z.string().optional(),
    sourceConfig: z.string().optional(),
    description: z.string().optional(),
    remark: z.string().optional(),
    status: z.enum(["1", "0"]),
    enabled: z.enum(["true", "false"]),
  })
  .superRefine((values, ctx) => {
    if (!values.sourceConfig?.trim()) return;
    try {
      JSON.parse(values.sourceConfig);
    } catch {
      ctx.addIssue({
        code: "custom",
        path: ["sourceConfig"],
        message: "请输入合法 JSON",
      });
    }
  });

type DatasetFormValues = z.infer<typeof datasetSchema>;

const blankValues: DatasetFormValues = {
  datasetCode: "",
  datasetName: "",
  datasetType: "WIDE_TABLE",
  sourceType: "CLICKHOUSE",
  sourceTable: "",
  sourceConfig: "",
  description: "",
  remark: "",
  status: "1",
  enabled: "true",
};

function toFormValues(dataset: DatasetDefinition): DatasetFormValues {
  return {
    datasetCode: dataset.datasetCode,
    datasetName: dataset.datasetName,
    datasetType: (dataset.datasetType as DatasetFormValues["datasetType"]) ?? "WIDE_TABLE",
    sourceType: (dataset.sourceType as DatasetFormValues["sourceType"]) ?? "CLICKHOUSE",
    sourceTable: dataset.sourceTable ?? "",
    sourceConfig: dataset.sourceConfig ?? "",
    description: dataset.description ?? "",
    remark: dataset.remark ?? "",
    status: dataset.status === 0 ? "0" : "1",
    enabled: dataset.enabled === false ? "false" : "true",
  };
}

export default function DatasetManager() {
  const { hasPermission } = usePermission();
  const canCreate = hasPermission("analytics:metadata:create-dataset");
  const canUpdate = hasPermission("analytics:metadata:update-dataset");
  const canDelete = hasPermission("analytics:metadata:delete-dataset");
  const canListFields = hasPermission("analytics:metadata:list-fields");

  const [page, setPage] = useState(1);
  const [keywordDraft, setKeywordDraft] = useState("");
  const [keyword, setKeyword] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDataset, setEditingDataset] = useState<DatasetDefinition | null>(null);
  const [fieldsDataset, setFieldsDataset] = useState<DatasetDefinition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DatasetDefinition | null>(null);

  const form = useForm<DatasetFormValues>({
    resolver: zodResolver(datasetSchema),
    defaultValues: blankValues,
    mode: "onBlur",
  });

  const { data, isLoading } = useDatasetList({ page, size: PAGE_SIZE, keyword });
  const createDataset = useCreateDataset();
  const updateDataset = useUpdateDataset();
  const deleteDataset = useDeleteDataset();

  const rows = data?.records ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, data?.pages ?? 1);
  const isPending = createDataset.isPending || updateDataset.isPending;

  const applySearch = () => {
    setPage(1);
    setKeyword(keywordDraft.trim());
  };

  const openCreate = () => {
    setEditingDataset(null);
    form.reset(blankValues);
    setDialogOpen(true);
  };

  const openEdit = (dataset: DatasetDefinition) => {
    setEditingDataset(dataset);
    form.reset(toFormValues(dataset));
    setDialogOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const input = buildDatasetInput({
      datasetCode: values.datasetCode,
      datasetName: values.datasetName,
      datasetType: values.datasetType,
      sourceType: values.sourceType,
      sourceTable: values.sourceTable,
      sourceConfig: values.sourceConfig,
      description: values.description,
      remark: values.remark,
      status: Number(values.status),
      enabled: values.enabled === "true",
    });

    try {
      if (editingDataset) {
        await updateDataset.mutateAsync({ id: editingDataset.id, data: input });
        toast.success("数据集已更新");
      } else {
        await createDataset.mutateAsync(input);
        toast.success("数据集已创建");
      }
      setDialogOpen(false);
      setEditingDataset(null);
    } catch (error) {
      toast.error(resolveErrorMessage(error, "保存数据集失败"));
    }
  });

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDataset.mutateAsync(deleteTarget.id);
      toast.success("数据集已删除");
    } catch (error) {
      toast.error(resolveErrorMessage(error, "删除数据集失败"));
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
              placeholder="搜索数据集编码或名称"
              className="h-8 w-64 text-xs"
              value={keywordDraft}
              onChange={(event) => setKeywordDraft(event.target.value)}
            />
            <Button type="submit" variant="outline" size="icon" className="size-8" aria-label="搜索">
              <Search />
            </Button>
          </form>
          <TableToolbarEnd>
            <span className="text-muted-foreground text-xs">共 {total} 个数据集</span>
            <Button size="sm" disabled={!canCreate} onClick={openCreate}>
              <Plus />
              新建数据集
            </Button>
          </TableToolbarEnd>
        </TableToolbar>

        {isLoading ? (
          <TableLoading />
        ) : rows.length === 0 ? (
          <TableEmpty>暂无数据集</TableEmpty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[220px]">数据集</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>来源</TableHead>
                <TableHead>描述</TableHead>
                <TableHead className="text-center">状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((dataset) => (
                <TableRow key={dataset.id}>
                  <TableCell>
                    <div className="font-semibold">{dataset.datasetName}</div>
                    <div className="text-muted-foreground mt-0.5 font-mono text-xs">
                      {dataset.datasetCode}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {DATASET_TYPE_OPTIONS.find(
                        (option) => option.value === dataset.datasetType
                      )?.label ?? dataset.datasetType}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs">{dataset.sourceType}</div>
                    <div className="text-muted-foreground font-mono text-xs">
                      {dataset.sourceTable || "-"}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-[260px] truncate">
                    {dataset.description || "-"}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant={
                        dataset.enabled && dataset.status !== 0 ? "success" : "destructive"
                      }
                    >
                      {dataset.enabled && dataset.status !== 0 ? "启用" : "禁用"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="字段管理"
                        disabled={!canListFields}
                        onClick={() => setFieldsDataset(dataset)}
                      >
                        <TableProperties />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="编辑数据集"
                        disabled={!canUpdate}
                        onClick={() => openEdit(dataset)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="删除数据集"
                        className="text-destructive hover:text-destructive"
                        disabled={!canDelete}
                        onClick={() => setDeleteTarget(dataset)}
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
            <DialogTitle>{editingDataset ? "编辑数据集" : "新建数据集"}</DialogTitle>
            <DialogDescription>
              数据集编码创建后不可修改；来源配置必须是合法 JSON。
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="datasetCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>数据集编码</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="例如 sales_daily"
                          disabled={Boolean(editingDataset)}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="datasetName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>数据集名称</FormLabel>
                      <FormControl>
                        <Input placeholder="例如 销售日报" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="datasetType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>数据集类型</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="选择类型" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DATASET_TYPE_OPTIONS.map((option) => (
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
                  name="sourceType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>数据源类型</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="选择数据源" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {SOURCE_TYPE_OPTIONS.map((option) => (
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
              </div>

              <FormField
                control={form.control}
                name="sourceTable"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>来源表</FormLabel>
                    <FormControl>
                      <Input placeholder="analytics.dwd_sales_detail" {...field} />
                    </FormControl>
                    <FormDescription>
                      ClickHouse 数据集填库表名，例如 analytics.dwd_sales_detail。
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="sourceConfig"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>来源配置</FormLabel>
                    <FormControl>
                      <Textarea rows={3} placeholder={'例如 {"cluster":"default"}'} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
                <FormField
                  control={form.control}
                  name="enabled"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>是否可查询</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="是否可查询" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="true">可查询</SelectItem>
                          <SelectItem value="false">不可查询</SelectItem>
                        </SelectContent>
                      </Select>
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

      {fieldsDataset && (
        <DatasetFieldManager
          dataset={fieldsDataset}
          onClose={() => setFieldsDataset(null)}
        />
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确定删除该数据集？</AlertDialogTitle>
            <AlertDialogDescription>
              删除后引用它的看板与订阅会失效，此操作不可撤销。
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
