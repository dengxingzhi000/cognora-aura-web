"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import { toast } from "@/lib/toast";
import client from "@/lib/api/client";

const ROLE_OPTIONS = [
  { value: "admin", label: "管理员" },
  { value: "operator", label: "操作员" },
  { value: "viewer", label: "查看者" },
];

const userSchema = z.object({
  username: z.string().min(1, "请输入用户名"),
  email: z.string().min(1, "请输入邮箱").email("请输入正确的邮箱"),
  phone: z.string().optional(),
  department: z.string().optional(),
  roleIds: z.array(z.string()),
});

type UserFormValues = z.infer<typeof userSchema>;

const blankValues: UserFormValues = {
  username: "",
  email: "",
  phone: "",
  department: "",
  roleIds: [],
};

export default function UserFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const isEdit = id !== "add";

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: blankValues,
    mode: "onBlur",
  });

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    const load = async () => {
      try {
        const response = await client.get("/users/" + id);
        if (cancelled) return;
        const data = response.data.data as Partial<UserFormValues>;
        form.reset({
          username: data.username ?? "",
          email: data.email ?? "",
          phone: data.phone ?? "",
          department: data.department ?? "",
          roleIds: data.roleIds ?? [],
        });
      } catch {
        if (!cancelled) toast.error("加载用户失败");
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (isEdit) {
        await client.put("/users/" + id, values);
        toast.success("更新成功");
      } else {
        await client.post("/users", values);
        toast.success("创建成功");
      }
      router.push("/users");
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "操作失败";
      toast.error(message);
    }
  });

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>{isEdit ? "编辑用户" : "新增用户"}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>用户名</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
            <FormField
              control={form.control}
              name="department"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>部门</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="roleIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>角色</FormLabel>
                  <FormControl>
                    <MultiSelect
                      options={ROLE_OPTIONS}
                      value={field.value}
                      onValueChange={field.onChange}
                      placeholder="请选择角色"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex items-center gap-2">
              <Button type="submit">保存</Button>
              <Button type="button" variant="outline" onClick={() => router.push("/users")}>
                取消
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
