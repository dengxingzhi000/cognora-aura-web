"use client";

import { useEffect, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { toast } from "@/lib/toast";
import {
  useCreateUser,
  useDeptList,
  useRoleList,
  useUpdateUser,
  useUserDetail,
} from "../../hooks";
import type { Department, User } from "../../types";

interface UserFormProps {
  open: boolean;
  onClose: () => void;
  user?: User | null;
}

const userSchema = z.object({
  username: z
    .string()
    .min(4, "用户名至少 4 个字符")
    .max(32, "用户名最多 32 个字符")
    .regex(/^[a-zA-Z0-9_]+$/, "只能包含字母、数字和下划线"),
  password: z.string().optional(),
  displayName: z.string().min(1, "姓名必填"),
  deptId: z.string().optional(),
  roleIds: z.array(z.string()),
  email: z.string().email("邮箱格式不正确").optional().or(z.literal("")),
  phone: z
    .string()
    .regex(/^1[3-9]\d{9}$/, "手机号格式不正确")
    .optional()
    .or(z.literal("")),
});

type UserFormValues = z.infer<typeof userSchema>;

const blankValues: UserFormValues = {
  username: "",
  password: "",
  displayName: "",
  deptId: "",
  roleIds: [],
  email: "",
  phone: "",
};

function toDeptOptions(depts: Department[], depth = 0, group?: string): ComboboxOption[] {
  const options: ComboboxOption[] = [];
  for (const dept of depts) {
    const nextGroup = group ?? dept.name;
    options.push({
      value: dept.id,
      label: "· ".repeat(depth) + dept.name,
      group: depth === 0 ? dept.name : nextGroup,
    });
    if (dept.children?.length) {
      options.push(...toDeptOptions(dept.children, depth + 1, nextGroup));
    }
  }
  return options;
}

export default function UserForm({ open, onClose, user }: UserFormProps) {
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const { data: depts } = useDeptList();
  const { data: roles } = useRoleList();
  const {
    data: detail,
    isFetching: detailLoading,
    isError: detailError,
  } = useUserDetail(open && user ? user.id : "");

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: blankValues,
    mode: "onBlur",
  });

  const deptOptions = useMemo(() => toDeptOptions(depts ?? []), [depts]);

  useEffect(() => {
    if (!open) return;
    if (user) {
      const source = detail && !detailError ? detail : user;
      form.reset({
        username: source.username,
        password: "",
        displayName: source.displayName ?? user.displayName ?? "",
        deptId: source.deptId ?? "",
        roleIds: source.roleIds ?? [],
        email: source.email ?? "",
        phone: source.phone ?? "",
      });
    } else {
      form.reset(blankValues);
    }
  }, [open, user, detail, detailError, form]);

  const editingBlocked = Boolean(user) && (detailLoading || detailError || !detail);
  const isPending = createUser.isPending || updateUser.isPending || editingBlocked;

  const onSubmit = form.handleSubmit(async (values) => {
    if (!user && !values.password) {
      form.setError("password", { message: "初始密码必填" });
      return;
    }
    if (!user && values.password && values.password.length < 6) {
      form.setError("password", { message: "密码至少 6 个字符" });
      return;
    }

    const payload: Partial<User> & { password?: string } = {
      username: values.username.trim(),
      displayName: values.displayName.trim(),
      email: values.email?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
      deptId: values.deptId || undefined,
    };

    if (user) {
      payload.version = detail?.version;
      try {
        await updateUser.mutateAsync({ id: user.id, data: payload });
        onClose();
      } catch (error) {
        const message =
          (error as { response?: { data?: { message?: string } } })?.response?.data
            ?.message ?? "保存失败";
        toast.error(message);
      }
      return;
    }

    payload.password = values.password;
    payload.roleIds = values.roleIds;
    try {
      await createUser.mutateAsync(payload);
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{user ? "编辑用户" : "新建用户"}</DialogTitle>
          <DialogDescription>
            {user
              ? "编辑姓名、部门与联系方式；用户名与角色不在此处修改。"
              : "创建账号并分配部门与初始角色，带 * 的为必填项。"}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>用户名 *</FormLabel>
                    <FormControl>
                      <Input autoComplete="off" disabled={Boolean(user)} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {!user && (
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>初始密码 *</FormLabel>
                      <FormControl>
                        <Input type="password" autoComplete="new-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="displayName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>姓名 *</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="deptId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>所属部门</FormLabel>
                    <FormControl>
                      <Combobox
                        options={deptOptions}
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="选择部门"
                        allowClear
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {!user && (
              <FormField
                control={form.control}
                name="roleIds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>角色</FormLabel>
                    <div className="max-h-40 space-y-1 overflow-y-auto rounded-sm border p-2">
                      {(roles ?? []).length === 0 ? (
                        <p className="text-muted-foreground text-xs">暂无可分配角色</p>
                      ) : (
                        (roles ?? []).map((role) => (
                          <label
                            key={role.id}
                            className="hover:bg-sunken flex cursor-pointer items-center gap-2 rounded-sm px-1.5 py-1 text-sm"
                          >
                            <Checkbox
                              checked={field.value.includes(role.id)}
                              onCheckedChange={(checked) =>
                                field.onChange(
                                  checked
                                    ? [...field.value, role.id]
                                    : field.value.filter((id) => id !== role.id)
                                )
                              }
                            />
                            <span className="flex-1 truncate">{role.name}</span>
                            <span className="text-muted-foreground font-mono text-xs">
                              {role.code}
                            </span>
                          </label>
                        ))
                      )}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid gap-4 sm:grid-cols-2">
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
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>手机号</FormLabel>
                    <FormControl>
                      <Input inputMode="tel" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {user && detailLoading && (
              <p className="text-muted-foreground text-xs">正在加载用户详情…</p>
            )}
            {user && detailError && (
              <p className="text-destructive text-xs">
                用户详情加载失败，暂时无法保存，请关闭后重试。
              </p>
            )}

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
