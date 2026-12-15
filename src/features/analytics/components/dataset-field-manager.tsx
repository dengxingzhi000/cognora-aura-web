"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
import { toast } from "@/lib/toast";
import { usePermission } from "@/hooks/use-permission";
import {
  useCreateDatasetField,
  useDatasetFields,
  useDeleteDatasetField,
  useDimensionList,
  useMetricList,
  useUpdateDatasetField,
} from "../hooks";
import { buildFieldInput, resolveErrorMessage } from "../lib/metadata";
import type { DatasetDefinition, DatasetFieldDefinition, FieldType } from "../types";

const FIELD_TYPE_OPTIONS: Array<{ value: FieldType; label: string }> = [
  { value: "DIMENSION", label: "维度" },
  { value: "METRIC", label: "指标" },
  { value: "CALCULATED", label: "计算字段" },
];

const DATA_TYPE_OPTIONS = [
  "VARCHAR",
  "INT",
  "BIGINT",
  "DECIMAL",
  "DOUBLE",
  "DATE",
  "TIMESTAMPTZ",
  "BOOLEAN",
].map((value) => ({ value, label: value }));

const FIELD_TYPE_LABELS: Record<string, string> = {
  METRIC: "指标",
  DIMENSION: "维度",
  CALCULATED: "计算字段",
};

const fieldSchema = z
  .object({
    fieldCode: z
      .string()
      .min(1, "请输入字段编码")
      .regex(/^[A-Za-z_][A-Za-z0-9_]*$/, "仅支持字母、数字和下划线，且不能以数字开头"),
    fieldName: z.string().min(1, "请输入字段名称"),
    fieldType: z.enum(["DIMENSION", "METRIC", "CALCULATED"]),
    dataType: z.enum([
      "VARCHAR",
      "INT",
      "BIGINT",
      "DECIMAL",
      "DOUBLE",
      "DATE",
      "TIMESTAMPTZ",
      "BOOLEAN",
    ]),
    metricId: z.string().optional(),
    dimensionId: z.string().optional(),
    expr: z.string().optional(),
    description: z.string().optional(),
    sortOrder: z.string().optional(),
    status: z.enum(["1", "0"]),
    isHidden: z.enum(["false", "true"]),
    isPartitionKey: z.enum(["false", "true"]),
    isRequired: z.enum(["false", "true"]),
    remark: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.fieldType === "METRIC" && !values.metricId) {
      ctx.addIssue({ code: "custom", path: ["metricId"], message: "指标字段必须绑定指标" });
    }
    if (values.fieldType === "DIMENSION" && !values.dimensionId) {
      ctx.addIssue({
        code: "custom",
        path: ["dimensionId"],
        message: "维度字段必须绑定维度",
      });
    }
  });

type FieldFormValues = z.infer<typeof fieldSchema>;

const blankValues: FieldFormValues = {
  fieldCode: "",
  fieldName: "",
  fieldType: "DIMENSION",
  dataType: "VARCHAR",
  metricId: "",
  dimensionId: "",
  expr: "",
  description: "",
  sortOrder: "0",
  status: "1",
  isHidden: "false",
  isPartitionKey: "false",
  isRequired: "false",
  remark: "",
};

function toFormValues(field: DatasetFieldDefinition): FieldFormValues {
  return {
    fieldCode: field.fieldCode,
    fieldName: field.fieldName,
    fieldType: (field.fieldType as FieldFormValues["fieldType"]) ?? "DIMENSION",
    dataType: (field.dataType as FieldFormValues["dataType"]) ?? "VARCHAR",
    metricId: field.metricId ?? "",
    dimensionId: field.dimensionId ?? "",
    expr: field.expr ?? "",
    description: field.description ?? "",
    sortOrder: String(field.sortOrder ?? 0),
    status: field.status === 0 ? "0" : "1",
    isHidden: field.isHidden ? "true" : "false",
    isPartitionKey: field.isPartitionKey ? "true" : "false",
    isRequired: field.isRequired ? "true" : "false",
    remark: field.remark ?? "",
  };
}

interface DatasetFieldManagerProps {
  dataset: DatasetDefinition;
  onClose: () => void;
}

export default function DatasetFieldManager({ dataset, onClose }: DatasetFieldManagerProps) {
  const { hasPermission } = usePermission();
  const canCreate = hasPermission("analytics:metadata:create-field");
  const canUpdate = hasPermission("analytics:metadata:update-field");
  const canDelete = hasPermission("analytics:metadata:delete-field");

  const fieldsQuery = useDatasetFields(dataset.id);
  const metricsQuery = useMetricList({ page: 1, size: 500 });
  const dimensionsQuery = useDimensionList({ page: 1, size: 500 });
  const createField = useCreateDatasetField(dataset.id);
  const updateField = useUpdateDatasetField(dataset.id);
  const deleteField = useDeleteDatasetField(dataset.id);

  const [formOpen, setFormOpen] = useState(false);
  const [editingField, setEditingField] = useState<DatasetFieldDefinition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DatasetFieldDefinition | null>(null);

  const form = useForm<FieldFormValues>({
    resolver: zodResolver(fieldSchema),
    defaultValues: blankValues,
    mode: "onBlur",
  });
  const fieldType = form.watch("fieldType");

  const fields = fieldsQuery.data ?? [];
  const metricOptions = (metricsQuery.data?.records ?? []).map((metric) => ({
    value: metric.id,
    label: metric.metricName + " (" + metric.metricCode + ")",
  }));
  const dimensionOptions = (dimensionsQuery.data?.records ?? []).map((dimension) => ({
    value: dimension.id,
    label: dimension.dimName + " (" + dimension.dimCode + ")",
  }));
  const isPending = createField.isPending || updateField.isPending;

  const openCreate = () => {
    setEditingField(null);
    form.reset(blankValues);
    setFormOpen(true);
  };

  const openEdit = (field: DatasetFieldDefinition) => {
    setEditingField(field);
    form.reset(toFormValues(field));
    setFormOpen(true);
  };

  const cancelForm = () => {
    setFormOpen(false);
    setEditingField(null);
    form.reset(blankValues);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const input = buildFieldInput(
      {
        datasetId: dataset.id,
        fieldCode: values.fieldCode,
        fieldName: values.fieldName,
        fieldType: values.fieldType,
        dataType: values.dataType,
        metricId: values.fieldType === "METRIC" ? values.metricId : undefined,
        dimensionId:
          values.fieldType === "DIMENSION" ? values.dimensionId : undefined,
        expr: values.expr,
        description: values.description,
        sortOrder: Number(values.sortOrder) || 0,
        status: Number(values.status),
        isHidden: values.isHidden === "true",
        isPartitionKey: values.isPartitionKey === "true",
        isRequired: values.isRequired === "true",
        remark: values.remark,
      },
      dataset.id
    );

    try {
      if (editingField) {
        await updateField.mutateAsync({ id: editingField.id, data: input });
        toast.success("字段已更新");
      } else {
        await createField.mutateAsync(input);
        toast.success("字段已创建");
      }
      cancelForm();
    } catch (error) {
      toast.error(resolveErrorMessage(error, "保存字段失败"));
    }
  });

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteField.mutateAsync(deleteTarget.id);
      toast.success("字段已删除");
    } catch (error) {
      toast.error(resolveErrorMessage(error, "删除字段失败"));
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            字段管理 — {dataset.datasetName} ({dataset.datasetCode})
          </DialogTitle>
          <DialogDescription>
            字段是查询引擎唯一可见的列；隐藏字段不会出现在查询选择器里。
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-muted-foreground text-xs">共 {fields.length} 个字段</span>
          <Button size="sm" disabled={!canCreate || formOpen} onClick={openCreate}>
            <Plus />
            新增字段
          </Button>
        </div>

        {formOpen && (
          <Form {...form}>
            <form
              onSubmit={onSubmit}
              className="bg-sunken/40 space-y-4 rounded-lg border p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">
                  {editingField ? "编辑字段" : "新增字段"}
                </h3>
                <Button type="button" variant="ghost" size="sm" onClick={cancelForm}>
                  收起
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="fieldCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>字段编码</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="例如 order_date"
                          disabled={Boolean(editingField)}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="fieldName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>字段名称</FormLabel>
                      <FormControl>
                        <Input placeholder="例如 下单日期" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="fieldType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>字段类型</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="选择类型" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {FIELD_TYPE_OPTIONS.map((option) => (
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
                            <SelectValue placeholder="选择数据类型" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DATA_TYPE_OPTIONS.map((option) => (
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

                {fieldType === "METRIC" && (
                  <FormField
                    control={form.control}
                    name="metricId"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>关联指标</FormLabel>
                        <FormControl>
                          <Combobox
                            options={metricOptions}
                            value={field.value}
                            onValueChange={field.onChange}
                            placeholder="选择指标定义"
                            searchPlaceholder="搜索指标"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {fieldType === "DIMENSION" && (
                  <FormField
                    control={form.control}
                    name="dimensionId"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>关联维度</FormLabel>
                        <FormControl>
                          <Combobox
                            options={dimensionOptions}
                            value={field.value}
                            onValueChange={field.onChange}
                            placeholder="选择维度定义"
                            searchPlaceholder="搜索维度"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="expr"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>表达式</FormLabel>
                      <FormControl>
                        <Textarea rows={2} placeholder="例如 sum(pay_amount)" {...field} />
                      </FormControl>
                      <FormDescription>
                        留空时直接使用字段编码；计算字段通常需要填写列表达式。
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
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
                  name="isHidden"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>隐藏字段</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="是否隐藏" />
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
                  name="isPartitionKey"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>分区键</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="是否分区键" />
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
                  name="isRequired"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>必选字段</FormLabel>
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
                  name="remark"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>备注</FormLabel>
                      <FormControl>
                        <Textarea rows={2} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={cancelForm}>
                  取消
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "保存中…" : "保存字段"}
                </Button>
              </div>
            </form>
          </Form>
        )}

        <div className="max-h-[46vh] overflow-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[180px]">字段</TableHead>
                <TableHead className="min-w-[150px]">类型</TableHead>
                <TableHead>表达式</TableHead>
                <TableHead numeric>排序</TableHead>
                <TableHead className="text-center">状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fieldsQuery.isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground py-8 text-center">
                    加载中…
                  </TableCell>
                </TableRow>
              ) : fields.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground py-8 text-center">
                    暂无字段
                  </TableCell>
                </TableRow>
              ) : (
                fields.map((field) => (
                  <TableRow key={field.id}>
                    <TableCell>
                      <div className="font-medium">{field.fieldName}</div>
                      <div className="text-muted-foreground font-mono text-xs">
                        {field.fieldCode}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-wrap items-center gap-1">
                        <Badge variant="secondary">
                          {FIELD_TYPE_LABELS[field.fieldType] ?? field.fieldType}
                        </Badge>
                        <Badge variant="outline">{field.dataType}</Badge>
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[220px] truncate font-mono text-xs">
                      {field.expr || "-"}
                    </TableCell>
                    <TableCell numeric>{field.sortOrder}</TableCell>
                    <TableCell className="text-center">
                      <span className="flex flex-wrap items-center justify-center gap-1">
                        <Badge variant={field.status === 0 ? "destructive" : "success"}>
                          {field.status === 0 ? "禁用" : "启用"}
                        </Badge>
                        {field.isHidden && <Badge variant="outline">隐藏</Badge>}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="编辑字段"
                          disabled={!canUpdate}
                          onClick={() => openEdit(field)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="删除字段"
                          className="text-destructive hover:text-destructive"
                          disabled={!canDelete}
                          onClick={() => setDeleteTarget(field)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <AlertDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => !open && setDeleteTarget(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>确定删除该字段？</AlertDialogTitle>
              <AlertDialogDescription>
                删除后依赖该字段的查询会失败，此操作不可撤销。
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
      </DialogContent>
    </Dialog>
  );
}
