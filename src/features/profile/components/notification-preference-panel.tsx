"use client";

import { useState } from "react";
import { BellRing, Clock3, Info, RotateCcw } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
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
import { toApiError } from "@/lib/api/envelope";
import type { NotificationPreferenceDTO } from "@/lib/api/contracts/notification";
import {
  useNotificationPreferences,
  useProfile,
  useResetNotificationPreference,
  useSaveNotificationPreference,
} from "../hooks";

/**
 * Notification types combine the codes used by the notification list
 * (`SYSTEM|ORDER|INVENTORY|APPROVAL|SECURITY`) with `MARKETING`, which the
 * `sys_user_notification_preference` column comment also documents.
 */
const TYPES = [
  { code: "SYSTEM", label: "系统通知" },
  { code: "ORDER", label: "订单动态" },
  { code: "INVENTORY", label: "库存预警" },
  { code: "APPROVAL", label: "审批待办" },
  { code: "SECURITY", label: "安全提醒" },
  { code: "MARKETING", label: "营销消息" },
] as const;

type TypeCode = (typeof TYPES)[number]["code"];

/** Channel codes come from the `notify_channel` dictionary seed. */
const CHANNELS = [
  { code: "EMAIL", label: "邮件" },
  { code: "SMS", label: "短信" },
  { code: "DINGTALK", label: "钉钉" },
  { code: "WECOM", label: "企业微信" },
  { code: "WEBHOOK", label: "Webhook" },
] as const;

type ChannelItem = (typeof CHANNELS)[number];
type TypeItem = (typeof TYPES)[number];

/**
 * 没有显式记录时的默认策略：营销默认关闭（需要用户主动订阅），
 * 其余业务通知默认开启。保存任何一格后该格才有持久化记录。
 */
const DEFAULT_ENABLED: Record<TypeCode, boolean> = {
  SYSTEM: true,
  ORDER: true,
  INVENTORY: true,
  APPROVAL: true,
  SECURITY: true,
  MARKETING: false,
};

const isEnabled = (type: TypeCode, existing?: NotificationPreferenceDTO) =>
  existing?.enabled ?? DEFAULT_ENABLED[type];

const toTimeValue = (value?: string | null) => (value ? value.slice(0, 5) : "");

interface EditingPreference {
  type: TypeItem;
  channel: ChannelItem;
  existing?: NotificationPreferenceDTO;
}

export default function NotificationPreferencePanel() {
  const profile = useProfile();
  const userId = profile.data?.userId;
  const { data, isLoading, isError, error, refetch } =
    useNotificationPreferences(userId);
  const save = useSaveNotificationPreference();
  const reset = useResetNotificationPreference();
  const [editing, setEditing] = useState<EditingPreference | null>(null);
  const [quietStart, setQuietStart] = useState("");
  const [quietEnd, setQuietEnd] = useState("");
  const [quietError, setQuietError] = useState<string | null>(null);

  const preferences = data ?? [];
  const find = (notificationType: string, channel: string) =>
    preferences.find(
      (item) =>
        item.notificationType === notificationType && item.channel === channel,
    );

  const openQuietHours = (
    type: TypeItem,
    channel: ChannelItem,
    existing?: NotificationPreferenceDTO,
  ) => {
    setEditing({ type, channel, existing });
    setQuietStart(toTimeValue(existing?.quietHoursStart));
    setQuietEnd(toTimeValue(existing?.quietHoursEnd));
    setQuietError(null);
  };

  const submitQuietHours = async () => {
    if (!editing || !userId) return;
    if (Boolean(quietStart) !== Boolean(quietEnd)) {
      setQuietError("开始和结束时间需要同时填写");
      return;
    }
    if (quietStart && quietStart === quietEnd) {
      setQuietError("开始和结束时间不能相同");
      return;
    }
    setQuietError(null);
    try {
      await save.mutateAsync({
        userId,
        notificationType: editing.type.code,
        channel: editing.channel.code,
        enabled: isEnabled(editing.type.code, editing.existing),
        quietHoursStart: quietStart || null,
        quietHoursEnd: quietEnd || null,
        existing: editing.existing,
      });
      setEditing(null);
    } catch {
      // 保存失败由 mutation 的 onError 统一 toast。
    }
  };

  const resetToDefault = async () => {
    if (!editing || !userId) return;
    try {
      if (editing.existing?.id) {
        await reset.mutateAsync({ id: editing.existing.id, userId });
      }
      setEditing(null);
    } catch {
      // 失败由 mutation 的 onError 统一 toast。
    }
  };

  if (profile.isLoading || isLoading) {
    return (
      <Card>
        <CardContent className="space-y-3 py-6">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full rounded-lg" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (profile.isError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-sm font-medium">无法获取当前用户</p>
          <p className="text-muted-foreground text-xs">
            {toApiError(profile.error).message}
          </p>
          <Button variant="outline" size="sm" onClick={() => void profile.refetch()}>
            重试
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-sm font-medium">通知偏好加载失败</p>
          <p className="text-muted-foreground text-xs">{toApiError(error).message}</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            重试
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellRing className="size-4" />
            消息通知偏好
          </CardTitle>
          <CardDescription>
            勾选即启用相应渠道；未单独设置的项按默认策略生效。
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="border-border border-b">
                <th className="text-muted-foreground py-2 pr-4 text-left text-xs font-medium">
                  通知类型
                </th>
                {CHANNELS.map((channel) => (
                  <th
                    key={channel.code}
                    className="text-muted-foreground px-2 py-2 text-center text-xs font-medium"
                  >
                    {channel.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TYPES.map((type) => (
                <tr key={type.code} className="border-border border-b last:border-b-0">
                  <td className="py-3 pr-4">
                    <p className="text-sm font-medium">{type.label}</p>
                    <p className="text-muted-foreground text-[11px]">
                      {type.code}
                      {DEFAULT_ENABLED[type.code] ? "" : " · 默认关闭"}
                    </p>
                  </td>
                  {CHANNELS.map((channel) => {
                    const existing = find(type.code, channel.code);
                    const quietLabel =
                      existing?.quietHoursStart && existing?.quietHoursEnd
                        ? `${toTimeValue(existing.quietHoursStart)}–${toTimeValue(existing.quietHoursEnd)}`
                        : "免打扰";
                    return (
                      <td key={channel.code} className="px-2 py-3 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <Checkbox
                            checked={isEnabled(type.code, existing)}
                            disabled={save.isPending || !userId}
                            aria-label={`${type.label} ${channel.label}`}
                            onCheckedChange={(checked) =>
                              save.mutate({
                                userId: userId as string,
                                notificationType: type.code,
                                channel: channel.code,
                                enabled: checked === true,
                                quietHoursStart: existing?.quietHoursStart ?? null,
                                quietHoursEnd: existing?.quietHoursEnd ?? null,
                                existing,
                              })
                            }
                          />
                          <button
                            type="button"
                            disabled={!userId}
                            onClick={() => openQuietHours(type, channel, existing)}
                            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-[10px] transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Clock3 className="size-3" />
                            {quietLabel}
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="text-muted-foreground flex items-start gap-2 rounded-lg border border-dashed px-4 py-3 text-xs">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        <p>
          默认开启：系统通知、订单动态、库存预警、审批待办、安全提醒；营销消息默认关闭。
          免打扰时段按「通知类型 + 渠道」分别保存，支持跨零点（如 22:00–08:00），留空表示不启用。
          偏好作用于邮件、短信、钉钉、企业微信与 Webhook 等外部渠道，站内消息不受影响。
        </p>
      </div>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>免打扰时段</DialogTitle>
            <DialogDescription>
              {editing ? `${editing.type.label} · ${editing.channel.label}` : ""}
              ；该时段内暂停此渠道的通知发送。
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="quiet-hours-start">开始</Label>
              <Input
                id="quiet-hours-start"
                type="time"
                value={quietStart}
                onChange={(event) => setQuietStart(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quiet-hours-end">结束</Label>
              <Input
                id="quiet-hours-end"
                type="time"
                value={quietEnd}
                onChange={(event) => setQuietEnd(event.target.value)}
              />
            </div>
          </div>
          <p className="text-muted-foreground text-xs">两个时间都留空表示不启用免打扰。</p>
          {quietError ? (
            <p className="text-destructive text-xs">{quietError}</p>
          ) : null}
          {editing?.existing?.id ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground justify-self-start"
              disabled={reset.isPending}
              onClick={() => void resetToDefault()}
            >
              <RotateCcw className="size-3.5" />
              恢复默认
            </Button>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditing(null)}
            >
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={save.isPending}
              onClick={() => void submitQuietHours()}
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}