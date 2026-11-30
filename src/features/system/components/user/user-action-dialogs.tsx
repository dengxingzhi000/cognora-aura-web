"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  useForceLogoutUser,
  useGrantUserRoles,
  useLockUser,
  useDisableUser,
  useRoleList,
  useUserDetail,
  useUserStatistics,
} from "../../hooks";
import type { ResetPasswordResult, User } from "../../types";

interface BaseDialogProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onDone?: () => void;
}

export function UserRolesDialog({ open, user, onClose }: BaseDialogProps) {
  const { data: detail, isFetching: detailLoading, isError: detailError } = useUserDetail(open && user ? user.id : "");
  const { data: roles } = useRoleList();
  const grantRoles = useGrantUserRoles();
  const [roleIds, setRoleIds] = useState<string[]>([]);

  useEffect(() => {
    if (open && detail && !detailError) setRoleIds(detail.roleIds ?? []);
  }, [open, detail, detailError, user]);

  const toggleRole = (roleId: string, checked: boolean) => {
    setRoleIds((current) =>
      checked ? [...current, roleId] : current.filter((id) => id !== roleId)
    );
  };

  const submit = async () => {
    if (!user || detailLoading || detailError || !detail) return;
    await grantRoles
      .mutateAsync({ id: user.id, roleIds })
      .catch(() => undefined);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>分配角色</DialogTitle>
          <DialogDescription>
            {user?.displayName || user?.username} · 保存后覆盖原有角色。
          </DialogDescription>
        </DialogHeader>

        {detailLoading ? (
          <Skeleton className="h-36 w-full rounded-lg" />
        ) : (
          <ScrollArea className="h-56 rounded-lg border p-2">
            {!roles?.length ? (
              <p className="text-muted-foreground text-xs">暂无可分配角色</p>
            ) : (
              roles.map((role) => (
                <label key={role.id} className="flex items-center gap-2 py-1 text-sm">
                  <Checkbox
                    checked={roleIds.includes(role.id)}
                    onCheckedChange={(checked) =>
                      toggleRole(role.id, checked === true)
                    }
                  />
                  <span>{role.name}</span>
                </label>
              ))
            )}
          </ScrollArea>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button disabled={detailLoading || detailError || !detail || grantRoles.isPending} onClick={submit}>
            {grantRoles.isPending ? "保存中…" : "保存"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UserLockDialog({ open, user, onClose }: BaseDialogProps) {
  const lockUser = useLockUser();
  const [reason, setReason] = useState("");
  const [duration, setDuration] = useState(60);

  useEffect(() => {
    if (open) {
      setReason("");
      setDuration(60);
    }
  }, [open]);

  const submit = async () => {
    if (!user) return;
    await lockUser
      .mutateAsync({ id: user.id, lock: true, reason: reason.trim(), durationMinutes: duration })
      .catch(() => undefined);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>锁定账号</DialogTitle>
          <DialogDescription>
            {user?.displayName || user?.username} · 锁定到期后自动解锁。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="请输入锁定原因（会写入审计）"
            maxLength={200}
            rows={3}
          />
          <div>
            <label className="text-muted-foreground mb-1 block text-xs" htmlFor="lock-duration">
              锁定时长（分钟）
            </label>
            <Input
              id="lock-duration"
              type="number"
              min={1}
              value={duration}
              onChange={(event) => setDuration(Number(event.target.value))}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button
            variant="destructive"
            disabled={!reason.trim() || duration <= 0 || lockUser.isPending}
            onClick={submit}
          >
            {lockUser.isPending ? "处理中…" : "确认锁定"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UserDisableDialog({ open, user, onClose }: BaseDialogProps) {
  const disableUser = useDisableUser();
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  const submit = async () => {
    if (!user) return;
    await disableUser
      .mutateAsync({ id: user.id, reason: reason.trim() })
      .catch(() => undefined);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>禁用账号</DialogTitle>
          <DialogDescription>
            {user?.displayName || user?.username} · 禁用后立即强制下线。
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="请输入禁用原因（会写入审计）"
          maxLength={200}
          rows={3}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button
            variant="destructive"
            disabled={!reason.trim() || disableUser.isPending}
            onClick={submit}
          >
            {disableUser.isPending ? "处理中…" : "确认禁用"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UserForceLogoutDialog({ open, user, onClose }: BaseDialogProps) {
  const forceLogout = useForceLogoutUser();
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  const submit = async () => {
    if (!user) return;
    await forceLogout
      .mutateAsync({ id: user.id, reason: reason.trim() })
      .catch(() => undefined);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>强制下线</DialogTitle>
          <DialogDescription>
            将 {user?.displayName || user?.username} 的所有会话强制失效。
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="请输入下线原因"
          maxLength={200}
          rows={3}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button
            variant="destructive"
            disabled={!reason.trim() || forceLogout.isPending}
            onClick={submit}
          >
            {forceLogout.isPending ? "处理中…" : "确认下线"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ResetResultDialogProps {
  open: boolean;
  username?: string;
  result: ResetPasswordResult | null;
  onClose: () => void;
}

export function UserResetResultDialog({
  open,
  username,
  result,
  onClose,
}: ResetResultDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>密码已重置</DialogTitle>
          <DialogDescription>
            {result?.temporaryPassword
              ? `请将临时密码告知 ${username ?? "该用户"}，并提示其首次登录后修改。`
              : "未返回明文临时密码（需要重置密码查看权限）。"}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <div className="bg-muted rounded-lg p-3 font-mono text-sm">
            {result?.temporaryPassword || "(未返回临时密码)"}
          </div>
          {result?.expiresAt && (
            <p className="text-muted-foreground text-xs">临时密码有效期至 {result.expiresAt}</p>
          )}
          {result?.mustChangePassword && (
            <p className="text-xs">该用户下次登录必须修改密码。</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const STAT_LABELS: Record<string, string> = {
  roleCount: "角色数量",
  temporaryRoleCount: "临时角色数量",
  expiringRoleCount: "7 天内到期角色",
  dataScope: "数据范围",
  maxApprovalAmount: "最大审批金额",
};

const DATA_SCOPE_LABELS: Record<number, string> = {
  1: "全部数据",
  2: "本部门及以下数据",
  3: "本部门数据",
  4: "仅本人数据",
  5: "自定义数据",
};

const formatStatValue = (key: string, value: unknown): string => {
  if (value === null || value === undefined || value === "") return "-";
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;
  if (key === "dataScope" && !Number.isNaN(numeric)) {
    return DATA_SCOPE_LABELS[numeric] ?? `未知范围（${numeric}）`;
  }
  if (key === "maxApprovalAmount" && !Number.isNaN(numeric)) {
    return `¥ ${numeric.toLocaleString("zh-CN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

export function UserStatsDialog({ open, user, onClose }: BaseDialogProps) {
  const { data, isLoading } = useUserStatistics(open ? user?.id ?? null : null);
  const entries = Object.entries(data ?? {});

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>用户统计</DialogTitle>
          <DialogDescription>
            {user?.displayName || user?.username} · 统计为实时计算，不写入审计。
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <Skeleton className="h-32 w-full rounded-lg" />
        ) : entries.length === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-sm">
            暂无统计数据
          </p>
        ) : (
          <dl className="grid grid-cols-2 gap-3">
            {entries.map(([key, value]) => (
              <div key={key}>
                <dt className="text-muted-foreground text-[11px]">
                  {STAT_LABELS[key] ?? key}
                </dt>
                <dd className="mt-0.5 text-sm break-all">
                  {formatStatValue(key, value)}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
