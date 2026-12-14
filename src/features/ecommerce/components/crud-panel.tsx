"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { message } from "antd";
import { Plus, RefreshCw } from "lucide-react";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  TablePagination,
  TablePanel,
  TableToolbar,
} from "@/components/ui/table-shell";
import { Textarea } from "@/components/ui/textarea";
import type { MpPage } from "@/lib/api/contracts/page";
import { toApiError } from "@/lib/api/envelope";

/** 一个表单字段的声明式描述，数字/选择/JSON 在提交前统一转换。 */
export interface CrudField {
  name: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  type?: "text" | "number" | "select" | "textarea" | "json";
  options?: { value: string; label: string }[];
  defaultValue?: string;
  /** 占满一行（默认按两列排布）。 */
  wide?: boolean;
}

export interface CrudColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

interface CrudPanelProps<T> {
  title: string;
  description?: string;
  queryKey: string;
  load: (page: number, pageSize: number) => Promise<MpPage<T>>;
  columns: CrudColumn<T>[];
  rowKey: (row: T) => string | number;
  fields?: CrudField[];
  createLabel?: string;
  onCreate?: (payload: Record<string, unknown>) => Promise<unknown>;
  /** 行内「编辑」：复用 fields 的表单，按当前行回填后提交。 */
  onEdit?: (row: T, payload: Record<string, unknown>) => Promise<unknown>;
  /** 编辑时的初始值映射；缺省按同名字段直接取 String(row[name])。 */
  editDefaults?: (row: T) => Record<string, string>;
  onDelete?: (row: T) => Promise<unknown>;
  /** 行内额外操作（如状态切换、试算）；与删除并排渲染在同一列。 */
  rowActions?: (row: T) => ReactNode;
  toolbar?: ReactNode;
  emptyHint?: string;
  pageSize?: number;
  /** 额外筛选条件：参与 queryKey，变化时自动重新拉取。 */
  queryParams?: Record<string, unknown>;
}

function initialForm(fields: CrudField[]): Record<string, string> {
  const state: Record<string, string> = {};
  for (const field of fields) state[field.name] = field.defaultValue ?? "";
  return state;
}

function toPayload(
  fields: CrudField[],
  form: Record<string, string>
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const field of fields) {
    const raw = (form[field.name] ?? "").trim();
    if (!raw) continue;
    if (field.type === "number") {
      const value = Number(raw);
      if (!Number.isFinite(value)) {
        throw new Error(`${field.label} 必须是数字`);
      }
      payload[field.name] = value;
    } else if (field.type === "json") {
      try {
        payload[field.name] = JSON.parse(raw);
      } catch {
        throw new Error(`${field.label} 不是合法 JSON`);
      }
    } else {
      payload[field.name] = raw;
    }
  }
  return payload;
}

/**
 * 电商后台通用列表：查询 + 分页 + 可选的新建对话框 + 可选的删除。
 *
 * 电商层的 23 张表只做最小 CRUD，页面差异集中在列与字段声明上，
 * 所以这里用一份声明式面板承载，避免为每张表复制一套表格代码。
 */
export default function CrudPanel<T>({
  title,
  description,
  queryKey,
  load,
  columns,
  rowKey,
  fields = [],
  createLabel = "新建",
  onCreate,
  onEdit,
  editDefaults,
  onDelete,
  rowActions,
  toolbar,
  emptyHint = "暂无数据",
  pageSize = 20,
  queryParams,
}: CrudPanelProps<T>) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>(() =>
    initialForm(fields)
  );
  const [editTarget, setEditTarget] = useState<T | null>(null);

  const listQuery = useQuery({
    queryKey: ["ecommerce", queryKey, page, pageSize, queryParams],
    queryFn: () => load(page, pageSize),
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["ecommerce", queryKey] });

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => onCreate!(payload),
    onSuccess: () => {
      message.success("已保存");
      setCreateOpen(false);
      setForm(initialForm(fields));
      invalidate();
    },
    onError: (error) => message.error(toApiError(error).message),
  });

  const editMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => onEdit!(editTarget as T, payload),
    onSuccess: () => {
      message.success("已更新");
      setEditTarget(null);
      invalidate();
    },
    onError: (error) => message.error(toApiError(error).message),
  });

  const deleteMutation = useMutation({
    mutationFn: (row: T) => onDelete!(row),
    onSuccess: () => {
      message.success("已删除");
      invalidate();
    },
    onError: (error) => message.error(toApiError(error).message),
  });

  const rows = listQuery.data?.records ?? [];
  const total = listQuery.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  const submit = () => {
    try {
      createMutation.mutate(toPayload(fields, form));
    } catch (error) {
      message.error(error instanceof Error ? error.message : "表单校验失败");
    }
  };

  const submitEdit = () => {
    try {
      editMutation.mutate(toPayload(fields, form));
    } catch (error) {
      message.error(error instanceof Error ? error.message : "表单校验失败");
    }
  };

  const openEdit = (row: T) => {
    const defaults = editDefaults
      ? editDefaults(row)
      : Object.fromEntries(
          fields.map((field) => {
            const value = (row as Record<string, unknown>)[field.name];
            return [field.name, value === undefined || value === null ? "" : String(value)];
          })
        );
    setForm({ ...initialForm(fields), ...defaults });
    setEditTarget(row);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {description && (
            <p className="text-muted-foreground mt-0.5 text-[12px]">
              {description}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => invalidate()}
            disabled={listQuery.isFetching}
          >
            <RefreshCw />
            刷新
          </Button>
          {onCreate && fields.length > 0 && (
            <Button
              size="sm"
              onClick={() => {
                setForm(initialForm(fields));
                setCreateOpen(true);
              }}
            >
              <Plus />
              {createLabel}
            </Button>
          )}
        </div>
      </div>

      <TablePanel>
        {toolbar && <TableToolbar>{toolbar}</TableToolbar>}
        {listQuery.isLoading ? (
          <TableLoading />
        ) : listQuery.isError ? (
          <TableEmpty>
            加载失败：{toApiError(listQuery.error).message}
          </TableEmpty>
        ) : rows.length === 0 ? (
          <TableEmpty>{emptyHint}</TableEmpty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key} className={column.className}>
                    {column.header}
                  </TableHead>
                ))}
                {(onDelete || rowActions) && (
                  <TableHead className="w-28 text-right">操作</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={rowKey(row)}>
                  {columns.map((column) => (
                    <TableCell key={column.key} className={column.className}>
                      {column.render(row)}
                    </TableCell>
                  ))}
                  {(onDelete || rowActions) && (
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        {onEdit && fields.length > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => openEdit(row)}
                          >
                            编辑
                          </Button>
                        )}
                        {rowActions?.(row)}
                        {onDelete && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive h-7 px-2 text-xs"
                            disabled={deleteMutation.isPending}
                            onClick={() => {
                              deleteMutation.mutate(row);
                            }}
                          >
                            删除
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <TablePagination
          page={page}
          pageSize={pageSize}
          total={total}
          pageCount={pageCount}
          onPageChange={setPage}
        />
      </TablePanel>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{createLabel}</DialogTitle>
            <DialogDescription>
              只填写需要落库的字段；留空的字段保持数据库默认值。
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((field) => (
              <div
                key={field.name}
                className={field.wide ? "space-y-1 sm:col-span-2" : "space-y-1"}
              >
                <Label className="text-xs">
                  {field.label}
                  {field.required && (
                    <span className="text-destructive ml-1">*</span>
                  )}
                </Label>
                {field.type === "select" ? (
                  <Select
                    value={form[field.name] ?? ""}
                    onValueChange={(value) =>
                      setForm((prev) => ({ ...prev, [field.name]: value }))
                    }
                  >
                    <SelectTrigger size="sm" className="w-full text-xs">
                      <SelectValue placeholder={field.placeholder ?? "请选择"} />
                    </SelectTrigger>
                    <SelectContent>
                      {(field.options ?? []).map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : field.type === "textarea" || field.type === "json" ? (
                  <Textarea
                    rows={field.type === "json" ? 4 : 3}
                    value={form[field.name] ?? ""}
                    placeholder={field.placeholder}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        [field.name]: event.target.value,
                      }))
                    }
                  />
                ) : (
                  <Input
                    type={field.type === "number" ? "number" : "text"}
                    value={form[field.name] ?? ""}
                    placeholder={field.placeholder}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        [field.name]: event.target.value,
                      }))
                    }
                  />
                )}
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button disabled={createMutation.isPending} onClick={submit}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={editTarget !== null} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>编辑</DialogTitle>
            <DialogDescription>只提交需要变更的字段；留空表示保持原值。</DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((field) => (
              <div
                key={field.name}
                className={field.wide ? "space-y-1 sm:col-span-2" : "space-y-1"}
              >
                <Label className="text-xs">{field.label}</Label>
                {field.type === "select" ? (
                  <Select
                    value={form[field.name] ?? ""}
                    onValueChange={(value) =>
                      setForm((prev) => ({ ...prev, [field.name]: value }))
                    }
                  >
                    <SelectTrigger size="sm" className="w-full text-xs">
                      <SelectValue placeholder={field.placeholder ?? "请选择"} />
                    </SelectTrigger>
                    <SelectContent>
                      {(field.options ?? []).map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : field.type === "textarea" || field.type === "json" ? (
                  <Textarea
                    rows={field.type === "json" ? 4 : 3}
                    value={form[field.name] ?? ""}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, [field.name]: event.target.value }))
                    }
                  />
                ) : (
                  <Input
                    type={field.type === "number" ? "number" : "text"}
                    value={form[field.name] ?? ""}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, [field.name]: event.target.value }))
                    }
                  />
                )}
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              取消
            </Button>
            <Button disabled={editMutation.isPending} onClick={submitEdit}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
