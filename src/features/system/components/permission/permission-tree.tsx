"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ChevronDown, ChevronRight, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { TableLoading } from "@/components/ui/table-shell";
import { toast } from "@/lib/toast";
import {
  useCreatePermission,
  useDeletePermission,
  usePermissionList,
  useUpdatePermission,
} from "../../hooks";
import type { Permission } from "../../types";

const TYPE_META: Record<
  Permission["type"],
  { label: string; variant: "default" | "info" | "success" | "warning" }
> = {
  directory: { label: "目录", variant: "default" },
  menu: { label: "菜单", variant: "info" },
  button: { label: "按钮", variant: "success" },
  data: { label: "数据", variant: "warning" },
};

const permissionSchema = z.object({
  parentId: z.string().optional(),
  name: z.string().min(1, "权限名称必填"),
  code: z
    .string()
    .min(1, "权限编码必填")
    .regex(/^[a-zA-Z0-9:_-]+$/, "仅支持字母、数字、冒号、下划线和中划线"),
  type: z.enum(["directory", "menu", "button", "data"]),
  path: z.string().optional(),
  icon: z.string().optional(),
  apiPath: z.string().optional(),
  httpMethod: z.string().optional(),
  sort: z.string().optional(),
  visible: z.boolean(),
  status: z.enum(["active", "disabled"]),
});

type PermissionFormValues = z.infer<typeof permissionSchema>;

const blankValues: PermissionFormValues = {
  parentId: "",
  name: "",
  code: "",
  type: "menu",
  path: "",
  icon: "",
  apiPath: "",
  httpMethod: "",
  sort: "0",
  visible: true,
  status: "active",
};

function flattenForParent(
  permissions: Permission[],
  excludeId: string | undefined,
  depth = 0,
  group?: string
): ComboboxOption[] {
  const options: ComboboxOption[] = [];
  for (const permission of permissions) {
    if (permission.id === excludeId) continue;
    const nextGroup = group ?? permission.name;
    options.push({
      value: permission.id,
      label: "· ".repeat(depth) + permission.name + " (" + permission.code + ")",
      group: depth === 0 ? permission.name : nextGroup,
    });
    if (permission.children?.length) {
      options.push(
        ...flattenForParent(permission.children, excludeId, depth + 1, nextGroup)
      );
    }
  }
  return options;
}

interface PermissionNodeProps {
  node: Permission;
  depth: number;
  collapsedKeys: Set<string>;
  onToggle: (key: string) => void;
  onAdd: (node: Permission) => void;
  onEdit: (node: Permission) => void;
  onDelete: (node: Permission) => void;
}

function PermissionNode({
  node,
  depth,
  collapsedKeys,
  onToggle,
  onAdd,
  onEdit,
  onDelete,
}: PermissionNodeProps) {
  const hasChildren = Boolean(node.children?.length);
  const open = !collapsedKeys.has(node.id);
  const meta = TYPE_META[node.type];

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
        <Badge variant={meta.variant}>{meta.label}</Badge>
        <code className="text-muted-foreground font-mono text-xs">{node.code}</code>
        {node.apiPath && (
          <span className="text-muted-foreground hidden text-xs md:inline">
            {node.httpMethod || "*"} {node.apiPath}
          </span>
        )}
        {node.status !== "active" && <Badge variant="secondary">禁用</Badge>}
        <span className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label="新增子权限"
            onClick={() => onAdd(node)}
          >
            <Plus />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label="编辑权限"
            onClick={() => onEdit(node)}
          >
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive size-7"
            aria-label="删除权限"
            onClick={() => onDelete(node)}
          >
            <Trash2 />
          </Button>
        </span>
      </div>
      {hasChildren && open && (
        <ul>
          {node.children!.map((child) => (
            <PermissionNode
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

export default function PermissionTree() {
  const { data: permissions, isLoading } = usePermissionList();
  const createPermission = useCreatePermission();
  const updatePermission = useUpdatePermission();
  const deletePermission = useDeletePermission();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Permission | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Permission | null>(null);
  const [collapsedKeys, setCollapsedKeys] = useState<Set<string>>(new Set());

  const form = useForm<PermissionFormValues>({
    resolver: zodResolver(permissionSchema),
    defaultValues: blankValues,
    mode: "onBlur",
  });

  const parentOptions = useMemo(
    () => flattenForParent(permissions ?? [], editing?.id),
    [permissions, editing]
  );

  const openCreate = (parent?: Permission) => {
    setEditing(null);
    form.reset({ ...blankValues, parentId: parent?.id ?? "" });
    setDialogOpen(true);
  };

  const openEdit = (permission: Permission) => {
    setEditing(permission);
    form.reset({
      parentId: permission.parentId ?? "",
      name: permission.name,
      code: permission.code,
      type: permission.type,
      path: permission.path ?? "",
      icon: permission.icon ?? "",
      apiPath: permission.apiPath ?? "",
      httpMethod: permission.httpMethod ?? "",
      sort: String(permission.sort ?? 0),
      visible: permission.visible ?? true,
      status: permission.status,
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
    const payload: Partial<Permission> = {
      parentId: values.parentId || null,
      name: values.name.trim(),
      code: values.code.trim(),
      type: values.type,
      path: values.path?.trim() || undefined,
      icon: values.icon?.trim() || undefined,
      apiPath: values.apiPath?.trim() || undefined,
      httpMethod: values.httpMethod || undefined,
      sort: Number.isNaN(Number(values.sort)) ? 0 : Number(values.sort),
      visible: values.visible,
      status: values.status,
    };

    try {
      if (editing) {
        await updatePermission.mutateAsync({ id: editing.id, data: payload });
      } else {
        await createPermission.mutateAsync(payload);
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
      await deletePermission.mutateAsync(deleteTarget.id);
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "删除失败";
      toast.error(message);
    } finally {
      setDeleteTarget(null);
    }
  };

  const isPending = createPermission.isPending || updatePermission.isPending;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="系统管理"
        title="权限管理"
        description="维护目录、菜单、按钮与 API 权限点，作为角色授权与接口鉴权的依据"
        actions={
          <Button onClick={() => openCreate()}>
            <Plus />
            新建权限
          </Button>
        }
      />
      <Card>
        <CardContent>
          {isLoading ? (
            <TableLoading className="p-0" />
          ) : (permissions ?? []).length === 0 ? (
            <EmptyState
              icon={<ShieldCheck />}
              title="暂无权限"
              description="创建目录、菜单、按钮或数据权限，作为角色授权与接口鉴权的依据。"
              action={
                <Button onClick={() => openCreate()}>
                  <Plus />
                  新建权限
                </Button>
              }
            />
          ) : (
            <ul>
              {(permissions ?? []).map((permission) => (
                <PermissionNode
                  key={permission.id}
                  node={permission}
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
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "编辑权限" : "新建权限"}</DialogTitle>
            <DialogDescription>
              权限编码需全局唯一；按钮与接口权限用于接口鉴权，菜单权限用于导航可见性。
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-4">
              <FormField
                control={form.control}
                name="parentId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>上级权限</FormLabel>
                    <FormControl>
                      <Combobox
                        options={parentOptions}
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="不选则为顶级目录"
                        searchPlaceholder="搜索权限名称或编码"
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
                      <FormLabel>权限名称</FormLabel>
                      <FormControl>
                        <Input placeholder="例如：用户管理" {...field} />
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
                      <FormLabel>权限编码</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="system:user:list"
                          disabled={Boolean(editing)}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>权限类型</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="选择类型" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="directory">目录</SelectItem>
                          <SelectItem value="menu">菜单</SelectItem>
                          <SelectItem value="button">按钮 / 操作</SelectItem>
                          <SelectItem value="data">数据权限</SelectItem>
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

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="path"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>路由路径</FormLabel>
                      <FormControl>
                        <Input placeholder="/system/user" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="icon"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>图标</FormLabel>
                      <FormControl>
                        <Input placeholder="例如 user / setting" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="apiPath"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>API 路径</FormLabel>
                      <FormControl>
                        <Input placeholder="例如 /api/system/users" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="httpMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>HTTP 方法</FormLabel>
                      <FormControl>
                        <Combobox
                          options={["GET", "POST", "PUT", "DELETE", "PATCH", "*"].map(
                            (method) => ({ value: method, label: method })
                          )}
                          value={field.value}
                          onValueChange={field.onChange}
                          placeholder="不限"
                          allowClear
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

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
                  name="visible"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center gap-3 pt-7">
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="cursor-pointer">菜单可见</FormLabel>
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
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
            <AlertDialogTitle>确定删除该权限？</AlertDialogTitle>
            <AlertDialogDescription>
              存在子权限或已被角色引用时不可删除。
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
