"use client";

import { useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, IdCard, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Skeleton } from "@/components/ui/skeleton";
import { toApiError } from "@/lib/api/envelope";
import { useUpdateProfile, useUploadAvatar, useProfile } from "../hooks";
import { diffProfile } from "../lib/profile-update";

const profileSchema = z.object({
  realName: z
    .string()
    .trim()
    .min(2, "姓名至少 2 个字符")
    .max(50, "姓名最多 50 个字符"),
  email: z
    .string()
    .trim()
    .refine((value) => value === "" || z.string().email().safeParse(value).success, {
      message: "请输入有效的邮箱地址",
    }),
  phone: z
    .string()
    .trim()
    .refine((value) => value === "" || /^1[3-9]\d{9}$/.test(value), {
      message: "请输入 11 位手机号",
    }),
  timezone: z.string().trim().max(64, "最多 64 个字符"),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const initials = (value: string) =>
  value.trim().slice(0, 1).toUpperCase() || "U";

/** 资料里还没保存时区时，用当前设备时区做默认值（也是会话地区展示的来源）。 */
const detectTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  } catch {
    return "";
  }
};

const InfoRow = ({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Mail;
  label: string;
  value?: string | null;
}) => (
  <div className="flex items-start gap-3 py-2.5">
    <span className="bg-muted mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md">
      <Icon className="text-muted-foreground size-3.5" />
    </span>
    <div className="min-w-0">
      <p className="text-muted-foreground text-[11px] tracking-wide uppercase">
        {label}
      </p>
      <p className="text-foreground truncate text-sm">{value || "未填写"}</p>
    </div>
  </div>
);

export default function ProfileOverview() {
  const locale = useLocale();
  const { data, isLoading, isError, error, refetch } = useProfile();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const [open, setOpen] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      realName: data?.realName ?? data?.username ?? "",
      email: data?.email ?? "",
      phone: data?.phone ?? "",
      timezone: data?.timezone ?? detectTimeZone(),
    },
  });

  const onAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setAvatarError("请选择图片文件");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError("图片不能超过 2 MB");
      return;
    }
    setAvatarError(null);
    try {
      await uploadAvatar.mutateAsync(file);
    } catch {
      // 上传失败由 mutation 的 onError 统一 toast，这里不重复展示。
    }
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!data) return;

    // Whitelisted fields only. `timezone` is sent only when userinfo exposes it,
    // so we never invent a value the backend did not give us.
    const current = {
      realName: data.realName ?? data.username ?? "",
      email: data.email ?? "",
      phone: data.phone ?? "",
      ...(data.timezone !== undefined ? { timezone: data.timezone ?? "" } : {}),
    };
    const next = {
      realName: values.realName,
      email: values.email,
      phone: values.phone,
      ...(data.timezone !== undefined ? { timezone: values.timezone } : {}),
    };

    const changes = diffProfile(current, next);
    if (Object.keys(changes).length === 0) {
      setOpen(false);
      return;
    }

    await updateProfile.mutateAsync(changes);
    setOpen(false);
  });

  if (isLoading) {
    return (
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-sm font-medium">个人资料加载失败</p>
          <p className="text-muted-foreground max-w-md text-xs">
            {toApiError(error).message}
          </p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            重试
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-7 text-center">
          {data.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={data.avatar}
              alt={data.realName || data.username}
              className="size-16 rounded-full border object-cover"
            />
          ) : (
            <div className="bg-primary/10 text-primary flex size-16 items-center justify-center rounded-full text-xl font-semibold">
              {initials(data.realName || data.username)}
            </div>
          )}
          <div>
            <p className="text-base font-semibold">{data.realName || data.username}</p>
            <p className="text-muted-foreground mt-0.5 text-xs">@{data.username}</p>
          </div>
          {data.roles?.length ? (
            <div className="flex flex-wrap justify-center gap-1.5">
              {data.roles.map((role) => (
                <Badge key={role} variant="secondary">
                  {role}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-xs">未分配角色</p>
          )}
          <Dialog
              open={open}
              onOpenChange={(next) => {
                setOpen(next);
                if (!next) setAvatarError(null);
              }}
            >
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="mt-1">
                编辑资料
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>编辑个人资料</DialogTitle>
                <DialogDescription>
                  修改仅对当前账号生效，保存后立即更新你的个人资料。
                </DialogDescription>
              </DialogHeader>
              <div className="flex items-center gap-3">
                {data.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={data.avatar}
                    alt="头像"
                    className="size-14 rounded-full border object-cover"
                  />
                ) : (
                  <div className="bg-primary/10 text-primary flex size-14 items-center justify-center rounded-full text-lg font-semibold">
                    {initials(data.realName || data.username)}
                  </div>
                )}
                <div className="min-w-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={uploadAvatar.isPending}
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    {uploadAvatar.isPending
                      ? "上传中…"
                      : data.avatar
                        ? "更换头像"
                        : "上传头像"}
                  </Button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={onAvatarChange}
                  />
                  <p className="text-muted-foreground mt-1.5 text-xs">
                    支持 PNG / JPG / WebP / GIF，不超过 2 MB。
                  </p>
                  {avatarError ? (
                    <p className="text-destructive mt-1 text-xs">{avatarError}</p>
                  ) : null}
                </div>
              </div>
              <Form {...form}>
                <form onSubmit={onSubmit} className="space-y-3">
                  <FormField
                    control={form.control}
                    name="realName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>姓名</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="请输入姓名" />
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
                          <Input {...field} type="email" placeholder="name@example.com" />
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
                          <Input {...field} placeholder="11 位手机号" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {data.timezone !== undefined && (
                    <FormField
                      control={form.control}
                      name="timezone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>时区 / 地区</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="例如 Asia/Shanghai（默认取当前设备时区）"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setOpen(false)}
                    >
                      取消
                    </Button>
                    <Button type="submit" disabled={updateProfile.isPending}>
                      {updateProfile.isPending ? "保存中…" : "保存"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>基本资料</CardTitle>
            <CardDescription>
              以下信息来自你的账号资料；如需修改姓名、邮箱、手机号或头像，请点击“编辑资料”。
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-border grid gap-x-6 divide-y sm:grid-cols-2">
            <InfoRow icon={IdCard} label="用户名" value={data.username} />
            <InfoRow icon={Mail} label="邮箱" value={data.email} />
            <InfoRow icon={Phone} label="手机号" value={data.phone} />
            <InfoRow icon={MapPin} label="所属部门" value={data.deptName} />
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href={`/${locale}/settings/security`}
            className="bg-card hover:bg-[var(--color-bg-hover)] group flex items-center justify-between rounded-xl border px-4 py-3 transition-colors"
          >
            <span className="flex items-center gap-3">
              <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                <ShieldCheck className="size-4" />
              </span>
              <span>
                <span className="block text-sm font-medium">账号安全</span>
                <span className="text-muted-foreground block text-xs">
                  修改密码、查看通行密钥
                </span>
              </span>
            </span>
            <ArrowRight className="text-muted-foreground size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href={`/${locale}/settings/notifications`}
            className="bg-card hover:bg-[var(--color-bg-hover)] group flex items-center justify-between rounded-xl border px-4 py-3 transition-colors"
          >
            <span className="flex items-center gap-3">
              <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                <Mail className="size-4" />
              </span>
              <span>
                <span className="block text-sm font-medium">通知偏好</span>
                <span className="text-muted-foreground block text-xs">
                  按类型与渠道控制提醒
                </span>
              </span>
            </span>
            <ArrowRight className="text-muted-foreground size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
