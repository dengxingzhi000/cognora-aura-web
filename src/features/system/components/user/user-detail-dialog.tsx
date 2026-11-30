"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserDetail } from "../../hooks";
import type { User } from "../../types";

const statusLabels: Record<User["status"], string> = {
  active: "启用",
  disabled: "禁用",
  locked: "锁定",
};

const statusVariants: Record<
  User["status"],
  "success" | "warning" | "destructive"
> = {
  active: "success",
  disabled: "destructive",
  locked: "warning",
};

function Field({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div>
      <dt className="text-muted-foreground text-[11px]">{label}</dt>
      <dd className="mt-0.5 text-sm break-all">{value ?? "-"}</dd>
    </div>
  );
}

interface UserDetailDialogProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
}

export function UserDetailDialog({ open, user, onClose }: UserDetailDialogProps) {
  const { data, isLoading } = useUserDetail(open && user ? user.id : "");
  const detail = data ?? user;

  const hasMaskedValue = [
    detail?.displayName,
    detail?.idCard,
    detail?.email,
    detail?.phone,
  ].some((value) => typeof value === "string" && value.includes("*"));

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>用户详情</DialogTitle>
          <DialogDescription>
            {detail?.displayName || detail?.username}
            {detail?.username ? `（${detail.username}）` : ""}
          </DialogDescription>
        </DialogHeader>

        {isLoading && !data ? (
          <Skeleton className="h-52 w-full rounded-lg" />
        ) : (
          <div className="space-y-4">
            {hasMaskedValue && (
              <p className="rounded-lg border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 px-3 py-2 text-xs">
                敏感字段已脱敏显示；没有敏感信息查看权限时只能看到掩码值，
                编辑保存不会覆盖真实数据。
              </p>
            )}

            <div className="flex items-center gap-2">
              <Badge variant={statusVariants[detail?.status ?? "disabled"]}>
                {statusLabels[detail?.status ?? "disabled"]}
              </Badge>
              {detail?.twoFactorEnabled && <Badge variant="secondary">已启用 2FA</Badge>}
              {detail?.forceChangePassword && (
                <Badge variant="outline">需修改密码</Badge>
              )}
              {detail?.version !== undefined && (
                <Badge variant="outline">资料版本 {detail.version}</Badge>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Field label="用户名" value={detail?.username} />
              <Field label="姓名" value={detail?.displayName} />
              <Field label="部门" value={detail?.deptName} />
              <Field label="邮箱" value={detail?.email} />
              <Field label="手机号" value={detail?.phone} />
              <Field label="身份证号" value={detail?.idCard} />
              <Field label="时区" value={detail?.timezone} />
              <Field label="用户等级" value={detail?.userLevel} />
              <Field label="账号类型" value={detail?.accountType} />
              <Field label="登录失败次数" value={detail?.loginAttempts} />
              <Field label="锁定截止" value={detail?.lockedUntil} />
              <Field label="锁定原因" value={detail?.lockReason} />
              <Field label="密码过期" value={detail?.passwordExpireTime} />
              <Field label="最后登录" value={detail?.lastLoginTime} />
              <Field label="最后登录 IP" value={detail?.lastLoginIp} />
              <Field label="创建时间" value={detail?.createdAt} />
              <Field label="更新时间" value={detail?.updatedAt} />
            </dl>

            <div>
              <p className="text-muted-foreground mb-1 text-[11px]">角色</p>
              <div className="flex flex-wrap gap-1">
                {(detail?.roles ?? []).length ? (
                  detail?.roles.map((role) => (
                    <Badge key={role} variant="secondary">
                      {role}
                    </Badge>
                  ))
                ) : (
                  <span className="text-muted-foreground text-xs">未分配角色</span>
                )}
              </div>
            </div>

            <div>
              <p className="text-muted-foreground mb-1 text-[11px]">
                操作权限（{detail?.permissions?.length ?? 0}）
              </p>
              <p className="text-muted-foreground text-xs">
                {detail?.permissions?.length
                  ? `已配置 ${detail.permissions.length} 项操作权限`
                  : "尚未配置操作权限"}
              </p>
            </div>

            {detail?.remark && (
              <div>
                <p className="text-muted-foreground mb-1 text-[11px]">备注</p>
                <p className="text-sm whitespace-pre-wrap">{detail.remark}</p>
              </div>
            )}
          </div>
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
