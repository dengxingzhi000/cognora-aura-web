"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { CheckboxTree, type CheckboxTreeNode } from "@/components/ui/checkbox-tree";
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
import { toast } from "@/lib/toast";
import {
  useCreateRole,
  usePermissionList,
  useRoleDetail,
  useUpdateRole,
} from "../../hooks";
import type { Permission, Role } from "../../types";

interface RoleFormProps {
  open: boolean;
  onClose: () => void;
  role?: Role | null;
}

const roleSchema = z.object({
  name: z.string().min(1, "角色名称必填"),
  code: z
    .string()
    .min(1, "角色编码必填")
    .regex(/^ROLE_[A-Z_]+$/, "格式必须为 ROLE_XXX"),
  description: z.string().optional(),
  dataScope: z.enum(["1", "2", "3", "4", "5"]),
  roleLevel: z.string().min(1, "角色等级必填"),
  sortOrder: z.string().optional(),
  status: z.enum(["active", "disabled"]),
});

type RoleFormValues = z.infer<typeof roleSchema>;

const blankValues: RoleFormValues = {
  name: "",
  code: "",
  description: "",
  dataScope: "4",
  roleLevel: "1",
  sortOrder: "0",
  status: "active",
};

function toPermissionNodes(permissions: Permission[]): CheckboxTreeNode[] {
  return permissions.map((permission) => ({
    key: permission.id,
    title: permission.name + "  " + permission.code,
    children: permission.children?.length
      ? toPermissionNodes(permission.children)
      : undefined,
  }));
}

export default function RoleForm({ open, onClose, role }: RoleFormProps) {
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const { data: permissions } = usePermissionList();
  const { data: roleDetail } = useRoleDetail(role?.id ?? "");

  const [permissionIds, setPermissionIds] = useState<string[]>([]);

  const form = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: blankValues,
    mode: "onBlur",
  });

  const permissionNodes = useMemo(
    () => toPermissionNodes(permissions ?? []),
    [permissions]
  );

  useEffect(() => {
    if (!open) return;
    if (role) {
      form.reset({
        name: role.name,
        code: role.code,
        description: role.description ?? "",
        dataScope: String(role.dataScope ?? 4) as RoleFormValues["dataScope"],
        roleLevel: String(role.roleLevel ?? 1),
        sortOrder: String(role.sortOrder ?? 0),
        status: role.status,
      });
      setPermissionIds(roleDetail?.permissionIds ?? role.permissionIds ?? []);
    } else {
      form.reset(blankValues);
      setPermissionIds([]);
    }
  }, [open, role, roleDetail, form]);

  const isPending = createRole.isPending || updateRole.isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    const payload: Partial<Role> = {
      name: values.name.trim(),
      code: values.code.trim(),
      description: values.description?.trim() || undefined,
      dataScope: Number(values.dataScope),
      roleLevel: Number(values.roleLevel),
      sortOrder: Number.isNaN(Number(values.sortOrder)) ? 0 : Number(values.sortOrder),
      status: values.status,
      permissionIds,
    };

    try {
      if (role) {
        await updateRole.mutateAsync({ id: role.id, data: payload });
      } else {
        await createRole.mutateAsync(payload);
      }
      onClose();
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "保存失败";
      toast.error(message);
    }
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{role ? "编辑角色" : "新建角色"}</DialogTitle>
          <DialogDescription>
            角色编码格式为 ROLE_XXX，创建后不可修改；权限勾选会同时保存父级与叶子节点。
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>角色名称 *</FormLabel>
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
                    <FormLabel>角色编码 *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="ROLE_WAREHOUSE_ADMIN"
                        disabled={Boolean(role)}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>格式：ROLE_ + 大写字母/下划线</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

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

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="dataScope"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>数据权限范围 *</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="选择范围" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="1">全部数据</SelectItem>
                        <SelectItem value="2">本部门</SelectItem>
                        <SelectItem value="3">本部门及以下</SelectItem>
                        <SelectItem value="4">仅本人</SelectItem>
                        <SelectItem value="5">自定义</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="roleLevel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>角色等级 *</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={9} {...field} />
                    </FormControl>
                    <FormDescription>数值越大可分配范围越广，超级管理员为 9</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                    <FormLabel>状态 *</FormLabel>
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

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <FormLabel>权限</FormLabel>
                <span className="text-muted-foreground text-xs">
                  已选 {permissionIds.length} 项
                </span>
              </div>
              <div className="rounded-sm border p-2">
                <CheckboxTree
                  nodes={permissionNodes}
                  checkedKeys={permissionIds}
                  onCheckedKeysChange={setPermissionIds}
                  emptyText="暂无可分配权限"
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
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
  );
}
