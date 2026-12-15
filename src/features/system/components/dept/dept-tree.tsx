"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Building2, ChevronDown, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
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
import { Card, CardContent } from "@/components/ui/card";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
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
import { PageHeader } from "@/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/ui/empty-state";
import { TableLoading } from "@/components/ui/table-shell";
import { toast } from "@/lib/toast";
import { useCreateDept, useDeleteDept, useDeptList, useUpdateDept } from "../../hooks";
import type { Department } from "../../types";

const deptSchema = z.object({
  parentId: z.string().optional(),
  name: z.string().min(1, "部门名称必填"),
  code: z
    .string()
    .min(1, "部门编码必填")
    .regex(/^[A-Z0-9_]+$/, "仅支持大写字母、数字和下划线"),
  leaderName: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("邮箱格式不正确").optional().or(z.literal("")),
  sort: z.string().optional(),
  status: z.enum(["active", "disabled"]),
});

type DeptFormValues = z.infer<typeof deptSchema>;

const blankValues: DeptFormValues = {
  parentId: "",
  name: "",
  code: "",
  leaderName: "",
  phone: "",
  email: "",
  sort: "0",
  status: "active",
};

function flattenForParent(
  depts: Department[],
  excludeId: string | undefined,
  depth = 0,
  group?: string
): ComboboxOption[] {
  const options: ComboboxOption[] = [];
  for (const dept of depts) {
    if (dept.id === excludeId) continue;
    const nextGroup = group ?? dept.name;
    options.push({
      value: dept.id,
      label: "· ".repeat(depth) + dept.name,
      group: depth === 0 ? dept.name : nextGroup,
    });
    if (dept.children?.length) {
      options.push(...flattenForParent(dept.children, excludeId, depth + 1, nextGroup));
    }
  }
  return options;
}

interface DeptNodeProps {
  node: Department;
  depth: number;
  collapsedKeys: Set<string>;
  onToggle: (key: string) => void;
  onAdd: (node: Department) => void;
  onEdit: (node: Department) => void;
  onDelete: (node: Department) => void;
}

function DeptNode({
  node,
  depth,
  collapsedKeys,
  onToggle,
  onAdd,
  onEdit,
  onDelete,
}: DeptNodeProps) {
  const hasChildren = Boolean(node.children?.length);
  const open = !collapsedKeys.has(node.id);

  return (
    <li>
      <div
        className="group hover:bg-sunken flex items-center gap-2 rounded-sm py-1.5 pr-2"
        style={{ paddingLeft: 6 + depth * 18 }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle(node.id)}
            aria-label={open ? "收起" : "展开"}
            className="text-muted-foreground flex size-5 shrink-0 items-center justify-center rounded-sm hover:text-foreground"
          >
            {open ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
          </button>
        ) : (
          <span className="size-5 shrink-0" />
        )}
        <span className="text-sm font-medium">{node.name}</span>
        <code className="text-muted-foreground font-mono text-xs">{node.code}</code>
        {node.leaderName && (
          <span className="text-muted-foreground hidden text-xs md:inline">
            负责人: {node.leaderName}
          </span>
        )}
        <span className="text-muted-foreground text-xs">
          {node.userCount ?? 0} 人 / {node.children?.length ?? 0} 子部门
        </span>
        {node.status !== "active" && <Badge variant="secondary">禁用</Badge>}
        <span className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label="新增子部门"
            onClick={() => onAdd(node)}
          >
            <Plus />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label="编辑部门"
            onClick={() => onEdit(node)}
          >
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive size-7"
            aria-label="删除部门"
            onClick={() => onDelete(node)}
          >
            <Trash2 />
          </Button>
        </span>
      </div>
      {hasChildren && open && (
        <ul>
          {node.children!.map((child) => (
            <DeptNode
              key={child.id}
              node={child}
              depth={depth + 1}
              collapsedKeys={collapsedKeys}
              onToggle={onToggle}
              onAdd={onAdd}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function DeptTree() {
  const { data: depts, isLoading } = useDeptList();
  const createDept = useCreateDept();
  const updateDept = useUpdateDept();
  const deleteDept = useDeleteDept();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);
  const [collapsedKeys, setCollapsedKeys] = useState<Set<string>>(new Set());

  const form = useForm<DeptFormValues>({
    resolver: zodResolver(deptSchema),
    defaultValues: blankValues,
    mode: "onBlur",
  });

  const parentOptions = useMemo(
    () => flattenForParent(depts ?? [], editing?.id),
    [depts, editing]
  );

  const openCreate = (parent?: Department) => {
    setEditing(null);
    form.reset({ ...blankValues, parentId: parent?.id ?? "" });
    setDialogOpen(true);
  };

  const openEdit = (dept: Department) => {
    setEditing(dept);
    form.reset({
      parentId: dept.parentId ?? "",
      name: dept.name,
      code: dept.code,
      leaderName: dept.leaderName ?? "",
      phone: dept.phone ?? "",
      email: dept.email ?? "",
      sort: String(dept.sort ?? 0),
      status: dept.status,
    });
    setDialogOpen(true);
  };

  const toggleCollapsed = (key: string) => {
    setCollapsedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const payload: Partial<Department> = {
      parentId: values.parentId || null,
      name: values.name.trim(),
      code: values.code.trim(),
      leaderName: values.leaderName?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
      email: values.email?.trim() || undefined,
      sort: Number.isNaN(Number(values.sort)) ? 0 : Number(values.sort),
      status: values.status,
    };

    try {
      if (editing) {
        await updateDept.mutateAsync({ id: editing.id, data: payload });
      } else {
        await createDept.mutateAsync(payload);
      }
      setDialogOpen(false);
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "保存失败";
      toast.error(message);
    }
  });

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDept.mutateAsync(deleteTarget.id);
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "删除失败";
      toast.error(message);
    } finally {
      setDeleteTarget(null);
    }
  };

  const isPending = createDept.isPending || updateDept.isPending;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="系统管理"
        title="部门管理"
        description="维护组织架构、部门编码、负责人与数据权限归属"
        actions={
          <Button onClick={() => openCreate()}>
            <Plus />
            新建部门
          </Button>
        }
      />
      <Card>
        <CardContent>
          {isLoading ? (
            <TableLoading className="p-0" />
          ) : (depts ?? []).length === 0 ? (
            <EmptyState
              icon={<Building2 />}
              title="暂无部门"
              description="建立组织架构后，用户归属与数据权限范围都以部门为准。"
              action={
                <Button onClick={() => openCreate()}>
                  <Plus />
                  新建部门
                </Button>
              }
            />
          ) : (
            <ul>
              {(depts ?? []).map((dept) => (
                <DeptNode
                  key={dept.id}
                  node={dept}
                  depth={0}
                  collapsedKeys={collapsedKeys}
                  onToggle={toggleCollapsed}
                  onAdd={openCreate}
                  onEdit={openEdit}
                  onDelete={setDeleteTarget}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "编辑部门" : "新建部门"}</DialogTitle>
            <DialogDescription>
              部门编码创建后不可修改；上级部门决定组织层级与数据权限范围。
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-4">
              <FormField
                control={form.control}
                name="parentId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>上级部门</FormLabel>
                    <FormControl>
                      <Combobox
                        options={parentOptions}
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="不选则为顶级部门"
                        allowClear
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>部门名称</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>部门编码</FormLabel>
                      <FormControl>
                        <Input placeholder="例如 PURCHASE" disabled={Boolean(editing)} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="leaderName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>负责人</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>联系电话</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>邮箱</FormLabel>
                    <FormControl>
                      <Input type="email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="sort"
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
                            <SelectValue placeholder="选择状态" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">启用</SelectItem>
                          <SelectItem value="disabled">禁用</SelectItem>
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

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确定删除该部门？</AlertDialogTitle>
            <AlertDialogDescription>
              删除前需先移走子部门与用户。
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
