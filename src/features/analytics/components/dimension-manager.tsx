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
  useCreateDimension,
  useDeleteDimension,
  useDimensionList,
  useUpdateDimension,
} from "../hooks";
import { buildDimensionInput, resolveErrorMessage } from "../lib/metadata";
import type { DimensionDefinition } from "../types";

const PAGE_SIZE = 20;

const DIM_TYPE_OPTIONS = [
  { value: "CATEGORICAL", label: "分类" },
  { value: "TIME", label: "时间" },
  { value: "NUMERIC", label: "数值" },
  { value: "GEO", label: "地理" },
  { value: "HIERARCHICAL", label: "层级" },
];

const DIM_DATA_TYPE_OPTIONS = [
  "VARCHAR",
  "INT",
  "BIGINT",
  "DATE",
  "TIMESTAMPTZ",
  "DECIMAL",
  "BOOLEAN",
].map((value) => ({ value, label: value }));

const DIM_TYPE_LABELS: Record<string, string> = {
  CATEGORICAL: "分类",
  TIME: "时间",
  NUMERIC: "数值",
  GEO: "地理",
  HIERARCHICAL: "层级",
};

const dimensionSchema = z.object({
  dimCode: z
    .string()
    .min(1, "请输入维度编码")
    .regex(/^[a-z0-9_]+$/, "仅支持小写字母、数字和下划线"),
  dimName: z.string().min(1, "请输入维度名称"),
  dimType: z.enum(["CATEGORICAL", "TIME", "NUMERIC", "GEO", "HIERARCHICAL"]),
  dataType: z.enum(["VARCHAR", "INT", "BIGINT", "DATE", "TIMESTAMPTZ", "DECIMAL", "BOOLEAN"]),
  parentDimId: z.string().optional(),
  hierarchyLevel: z.string().optional(),
  isRequired: z.enum(["false", "true"]),
  dictCode: z.string().optional(),
  status: z.enum(["1", "0"]),
  description: z.string().optional(),
  remark: z.string().optional(),
});

type DimensionFormValues = z.infer<typeof dimensionSchema>;

const blankValues: DimensionFormValues = {
  dimCode: "",
  dimName: "",
  dimType: "CATEGORICAL",
  dataType: "VARCHAR",
  parentDimId: "",
  hierarchyLevel: "1",
  isRequired: "false",
  dictCode: "",
  status: "1",
  description: "",
  remark: "",
};

function toFormValues(dimension: DimensionDefinition): DimensionFormValues {
  return {
    dimCode: dimension.dimCode,
    dimName: dimension.dimName,
    dimType: (dimension.dimType as DimensionFormValues["dimType"]) ?? "CATEGORICAL",
    dataType: (dimension.dataType as DimensionFormValues["dataType"]) ?? "VARCHAR",
    parentDimId: dimension.parentDimId ?? "",
    hierarchyLevel: String(dimension.hierarchyLevel ?? 1),
    isRequired: dimension.isRequired ? "true" : "false",
    dictCode: dimension.dictCode ?? "",
    status: dimension.status === 0 ? "0" : "1",
    description: dimension.description ?? "",
    remark: dimension.remark ?? "",
  };
}

export default function DimensionManager() {
  const { hasPermission } = usePermission();
  const canCreate = hasPermission("analytics:metadata:create-dimension");
  const canUpdate = hasPermission("analytics:metadata:update-dimension");
  const canDelete = hasPermission("analytics:metadata:delete-dimension");

  const [page, setPage] = useState(1);
  const [keywordDraft, setKeywordDraft] = useState("");
  const [keyword, setKeyword] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDimension, setEditingDimension] = useState<DimensionDefinition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DimensionDefinition | null>(null);

  const form = useForm<DimensionFormValues>({
    resolver: zodResolver(dimensionSchema),
    defaultValues: blankValues,
    mode: "onBlur",
  });

  const { data, isLoading } = useDimensionList({ page, size: PAGE_SIZE, keyword });
  const parentOptionsQuery = useDimensionList({ page: 1, size: 500 });
  const createDimension = useCreateDimension();
  const updateDimension = useUpdateDimension();
  const deleteDimension = useDeleteDimension();

  const rows = data?.records ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, data?.pages ?? 1);
  const parentOptions = (parentOptionsQuery.data?.records ?? [])
    .filter((dimension) => dimension.id !== editingDimension?.id)
    .map((dimension) => ({
      value: dimension.id,
      label: dimension.dimName + " (" + dimension.dimCode + ")",
    }));
  const isPending = createDimension.isPending || updateDimension.isPending;

  const applySearch = () => {
    setPage(1);
    setKeyword(keywordDraft.trim());
  };

  const openCreate = () => {
    setEditingDimension(null);
    form.reset(blankValues);
    setDialogOpen(true);
  };

  const openEdit = (dimension: DimensionDefinition) => {
    setEditingDimension(dimension);
    form.reset(toFormValues(dimension));
    setDialogOpen(true);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const input = buildDimensionInput({
      dimCode: values.dimCode,
      dimName: values.dimName,
      dimType: values.dimType,
      dataType: values.dataType,
      parentDimId: values.parentDimId,
      hierarchyLevel: Number(values.hierarchyLevel) || 1,
      isRequired: values.isRequired === "true",
      dictCode: values.dictCode,
      status: Number(values.status),
      description: values.description,
      remark: values.remark,
    });

    try {
      if (editingDimension) {
        await updateDimension.mutateAsync({ id: editingDimension.id, data: input });
        toast.success("维度已更新");
      } else {
        await createDimension.mutateAsync(input);
        toast.success("维度已创建");
      }
      setDialogOpen(false);
      setEditingDimension(null);
    } catch (error) {
      toast.error(resolveErrorMessage(error, "保存维度失败"));
    }
  });

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDimension.mutateAsync(deleteTarget.id);
      toast.success("维度已删除");
    } catch (error) {
      toast.error(resolveErrorMessage(error, "删除维度失败"));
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
              placeholder="搜索维度编码或名称"
              className="h-8 w-64 text-xs"
              value={keywordDraft}
              onChange={(event) => setKeywordDraft(event.target.value)}
            />
            <Button type="submit" variant="outline" size="icon" className="size-8" aria-label="搜索">
              <Search />
            </Button>
          </form>
          <TableToolbarEnd>
            <span className="text-muted-foreground text-xs">共 {total} 个维度</span>
            <Button size="sm" disabled={!canCreate} onClick={openCreate}>
              <Plus />
              新建维度
            </Button>
          </TableToolbarEnd>
        </TableToolbar>

        {isLoading ? (
          <TableLoading />
        ) : rows.length === 0 ? (
          <TableEmpty>暂无维度</TableEmpty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[200px]">维度</TableHead>
                <TableHead>类型</TableHead>
                <TableHead numeric>层级</TableHead>
                <TableHead>字典</TableHead>
                <TableHead className="text-center">状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((dimension) => (
                <TableRow key={dimension.id}>
                  <TableCell>
                    <div className="font-semibold">{dimension.dimName}</div>
                    <div className="text-muted-foreground mt-0.5 font-mono text-xs">
                      {dimension.dimCode}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs">
                      {DIM_TYPE_LABELS[dimension.dimType] ?? dimension.dimType}
                    </div>
                    <div className="text-muted-foreground font-mono text-xs">
                      {dimension.dataType}
                    </div>
                  </TableCell>
                  <TableCell numeric>{dimension.hierarchyLevel ?? 1}</TableCell>
                  <TableCell className="text-muted-foreground font-mono text-xs">
                    {dimension.dictCode || "-"}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={dimension.status === 0 ? "destructive" : "success"}>
                      {dimension.status === 0 ? "禁用" : "启用"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="编辑维度"
                        disabled={!canUpdate}
                        onClick={() => openEdit(dimension)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="删除维度"
                        className="text-destructive hover:text-destructive"
                        disabled={!canDelete}
                        onClick={() => setDeleteTarget(dimension)}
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
            <DialogTitle>{editingDimension ? "编辑维度" : "新建维度"}</DialogTitle>
            <DialogDescription>
              维度编码创建后不可修改；层级维度通过「上级维度」串联。
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="dimCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>维度编码</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="例如 order_date"
                          disabled={Boolean(editingDimension)}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dimName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>维度名称</FormLabel>
                      <FormControl>
                        <Input placeholder="例如 下单日期" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dimType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>维度类型</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="选择类型" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DIM_TYPE_OPTIONS.map((option) => (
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
                          {DIM_DATA_TYPE_OPTIONS.map((option) => (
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
                  name="parentDimId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>上级维度</FormLabel>
                      <FormControl>
                        <Combobox
                          options={parentOptions}
                          value={field.value}
                          onValueChange={field.onChange}
                          placeholder="可选，用于层级维度"
                          allowClear
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="hierarchyLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>层级</FormLabel>
                      <FormControl>
                        <Input type="number" min={1} max={5} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dictCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>字典编码</FormLabel>
                      <FormControl>
                        <Input placeholder="例如 order_status" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="isRequired"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>是否必选</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="是否必选" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="false">否</SelectItem>
                          <SelectItem value="true">是</SelectItem>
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
            <AlertDialogTitle>确定删除该维度？</AlertDialogTitle>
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
