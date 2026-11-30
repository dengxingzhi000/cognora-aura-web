"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { KeyRound, Laptop, LogOut, MonitorSmartphone } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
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
import { Skeleton } from "@/components/ui/skeleton";
import { isEndpointUnavailable } from "@/lib/api/availability";
import { toApiError } from "@/lib/api/envelope";
import type { WebAuthnCredentialDTO } from "@/lib/api/contracts/auth";
import { UnavailableCard } from "@/features/settings/components/unavailable-card";
import { TwoFactorCard } from "./two-factor-card";
import {
  useChangePassword,
  useDeletePasskey,
  useDeactivatePasskey,
  useLoginSessions,
  useLogoutOtherSessions,
  usePasskeys,
  useRenamePasskey,
} from "../hooks";

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, "请输入当前密码"),
    newPassword: z
      .string()
      .min(8, "新密码至少 8 位")
      .max(64, "新密码最多 64 位")
      .regex(/[A-Za-z]/, "新密码需包含字母")
      .regex(/\d/, "新密码需包含数字"),
    confirmPassword: z.string().min(1, "请再次输入新密码"),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "两次输入的新密码不一致",
  })
  .refine((values) => values.oldPassword !== values.newPassword, {
    path: ["newPassword"],
    message: "新密码不能与当前密码相同",
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

const formatTime = (value: string | null | undefined, locale: string) =>
  value ? new Date(value).toLocaleString(locale) : "—";

function ChangePasswordCard() {
  const changePassword = useChangePassword();
  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { oldPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await changePassword.mutateAsync({
      oldPassword: values.oldPassword,
      newPassword: values.newPassword,
    });
    form.reset();
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="size-4" />
          修改密码
        </CardTitle>
        <CardDescription>
          修改成功后当前会话保持登录，其他设备不受影响。
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={onSubmit} className="grid max-w-lg gap-3">
            <FormField
              control={form.control}
              name="oldPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>当前密码</FormLabel>
                  <FormControl>
                    <Input {...field} type="password" autoComplete="current-password" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>新密码</FormLabel>
                  <FormControl>
                    <Input {...field} type="password" autoComplete="new-password" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>确认新密码</FormLabel>
                  <FormControl>
                    <Input {...field} type="password" autoComplete="new-password" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div>
              <Button type="submit" disabled={changePassword.isPending}>
                {changePassword.isPending ? "提交中…" : "修改密码"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

const PASSKEY_TRANSPORT_LABELS: Record<string, string> = {
  usb: "USB",
  nfc: "NFC",
  ble: "蓝牙",
  internal: "内置",
  hybrid: "跨设备",
};

/** 未命名凭证不要再显示「未命名设备」：退回验证器形态，至少能区分内置与安全密钥。 */
const passkeyDisplayName = (credential: WebAuthnCredentialDTO) => {
  const name = credential.deviceName?.trim();
  if (name) return name;
  if (credential.authenticatorAttachment === "platform") return "平台内置验证器";
  if (credential.authenticatorAttachment === "cross-platform") return "安全密钥";
  return "通行密钥";
};

const passkeyDetails = (credential: WebAuthnCredentialDTO) => {
  const transports = (credential.transports ?? "")
    .split(",")
    .map((item) => {
      const code = item.trim().toLowerCase();
      return code ? (PASSKEY_TRANSPORT_LABELS[code] ?? code) : "";
    })
    .filter(Boolean);
  const sync =
    credential.backupState === true
      ? "已同步"
      : credential.backupState === false
        ? "仅本机"
        : null;
  return [...transports, sync].filter(Boolean).join(" · ");
};

function PasskeyCard() {
  const locale = useLocale();
  const { data, isLoading, isError, error, refetch } = usePasskeys();
  const renamePasskey = useRenamePasskey();
  const deactivatePasskey = useDeactivatePasskey();
  const deletePasskey = useDeletePasskey();

  const [renaming, setRenaming] = useState<WebAuthnCredentialDTO | null>(null);
  const [deleting, setDeleting] = useState<WebAuthnCredentialDTO | null>(null);
  const [name, setName] = useState("");

  const openRename = (credential: WebAuthnCredentialDTO) => {
    setRenaming(credential);
    setName(credential.deviceName ?? "");
  };

  const submitRename = async () => {
    if (!renaming || !name.trim()) return;
    await renamePasskey.mutateAsync({ id: renaming.credentialId, name: name.trim() });
    setRenaming(null);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MonitorSmartphone className="size-4" />
          通行密钥（登录设备凭证）
        </CardTitle>
        <CardDescription>
          这里展示已绑定到账号的安全密钥，可重命名、停用或删除。
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <p className="text-sm font-medium">通行密钥加载失败</p>
            <p className="text-muted-foreground text-xs">
              {toApiError(error).message}
            </p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              重试
            </Button>
          </div>
        ) : !data?.length ? (
          <div className="border-border text-muted-foreground rounded-lg border border-dashed px-4 py-8 text-center text-xs">
            尚未绑定任何通行密钥。绑定需在支持的浏览器中通过设备验证（指纹、面容或安全密钥）完成；本页仅支持查看与管理。
          </div>
        ) : (
          <div className="divide-border divide-y">
            {data.map((credential) => {
              const details = passkeyDetails(credential);
              return (
              <div
                key={credential.credentialId}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {passkeyDisplayName(credential)}
                    <Badge variant={credential.isActive ? "secondary" : "outline"}>
                      {credential.isActive ? "启用中" : "已停用"}
                    </Badge>
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    添加于 {formatTime(credential.createdTime, locale)} · 最近使用{" "}
                    {formatTime(credential.lastUsedAt, locale)}
                  </p>
                  {details ? (
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {details}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openRename(credential)}
                  >
                    重命名
                  </Button>
                  {credential.isActive && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={deactivatePasskey.isPending}
                      onClick={() =>
                        deactivatePasskey.mutate(credential.credentialId)
                      }
                    >
                      停用
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeleting(credential)}
                  >
                    删除
                  </Button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <Dialog open={Boolean(renaming)} onOpenChange={(open) => !open && setRenaming(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>重命名通行密钥</DialogTitle>
            <DialogDescription>仅修改本地显示名称，不影响凭证本身。</DialogDescription>
          </DialogHeader>
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="例如：办公室 MacBook"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenaming(null)}>
              取消
            </Button>
            <Button
              disabled={!name.trim() || renamePasskey.isPending}
              onClick={() => void submitRename()}
            >
              {renamePasskey.isPending ? "保存中…" : "保存"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="删除通行密钥"
        description="删除后该设备将无法再使用此密钥登录，且无法恢复。"
        confirmText="删除"
        destructive
        pending={deletePasskey.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          void deletePasskey
            .mutateAsync(deleting.credentialId)
            .then(() => setDeleting(null));
        }}
      />
    </Card>
  );
}

const DEVICE_TYPE_LABELS: Record<string, string> = {
  web: "浏览器",
  mobile: "移动端",
  desktop: "桌面客户端",
};

/**
 * Self-service sessions. The backend resolves device name/type and region from
 * the User-Agent + X-Timezone captured at login; a deployment without the
 * endpoint degrades to「暂不可用」rather than using the admin force-logout API.
 */
function SessionCard() {
  const locale = useLocale();
  const { data, isLoading, isError, error, refetch } = useLoginSessions();
  const logoutOthers = useLogoutOtherSessions();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const sessions = data ?? [];
  const otherSessions = sessions.filter((session) => !session.current);

  if (isError && isEndpointUnavailable(error)) {
    return (
      <UnavailableCard
        title="登录会话 / 退出其他设备"
        reason="登录设备列表暂未开放，暂时无法查看当前账号的登录设备或退出其他设备。"
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Laptop className="size-4" />
              登录会话 / 退出其他设备
            </CardTitle>
            <CardDescription>
              可查看当前账号的登录设备，并一键退出其他设备；当前设备不可退出。
            </CardDescription>
          </div>
          {!isLoading && !isError && sessions.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              disabled={!otherSessions.length || logoutOthers.isPending}
              onClick={() => setConfirmOpen(true)}
            >
              <LogOut className="size-3.5" />
              退出其他设备
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <p className="text-sm font-medium">登录会话加载失败</p>
            <p className="text-muted-foreground text-xs">
              {toApiError(error).message}
            </p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              重试
            </Button>
          </div>
        ) : !sessions.length ? (
          <div className="border-border text-muted-foreground rounded-lg border border-dashed px-4 py-8 text-center text-xs">
            当前没有可展示的登录会话。
          </div>
        ) : (
          <>
            <div className="divide-border divide-y">
              {sessions.map((session) => (
                <div
                  key={session.sessionId}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      {session.deviceName ||
                        DEVICE_TYPE_LABELS[session.deviceType ?? ""] ||
                        "未知设备"}
                      {session.current && <Badge>当前设备</Badge>}
                    </p>
                    <p className="text-muted-foreground mt-1 text-xs">
                      {[
                        session.deviceType
                          ? (DEVICE_TYPE_LABELS[session.deviceType] ??
                            session.deviceType)
                          : null,
                        session.ip,
                        session.location,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      最后活跃 {formatTime(session.lastActiveAt, locale)}
                    </p>
                  </div>
                  <span className="text-muted-foreground text-xs">
                    {session.current
                      ? "当前设备不可退出"
                      : session.createdAt
                        ? `登录于 ${formatTime(session.createdAt, locale)}`
                        : null}
                  </span>
                </div>
              ))}
            </div>
            {!otherSessions.length && (
              <p className="text-muted-foreground mt-3 text-xs">
                当前仅此设备登录，无需退出其他设备。
              </p>
            )}
          </>
        )}
      </CardContent>

      <ConfirmDialog
        open={confirmOpen}
        title="退出其他设备"
        description={`将退出 ${otherSessions.length} 个其他设备，当前设备的登录会保留。`}
        confirmText="退出其他设备"
        destructive
        pending={logoutOthers.isPending}
        onOpenChange={setConfirmOpen}
        onConfirm={() => {
          void logoutOthers
            .mutateAsync()
            .then(() => setConfirmOpen(false))
            .catch(() => setConfirmOpen(false));
        }}
      />
    </Card>
  );
}

export default function SecuritySettings() {
  return (
    <div className="space-y-4">
      <ChangePasswordCard />
      <TwoFactorCard />
      <PasskeyCard />
      <SessionCard />
    </div>
  );
}
