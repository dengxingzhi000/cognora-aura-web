"use client";

import { useState } from "react";
import { Laptop, ShieldOff } from "lucide-react";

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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermission } from "@/hooks/use-permission";
import { useRevokeUserSession, useUserSessions } from "../../hooks";
import type { User, UserSession } from "../../types";

interface UserSessionsDialogProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
}

export function UserSessionsDialog({ open, user, onClose }: UserSessionsDialogProps) {
  const { data, isLoading } = useUserSessions(user?.id ?? "", open);
  const { hasPermission } = usePermission();
  const canRevoke = hasPermission("system:user:session:revoke");
  const revoke = useRevokeUserSession();
  const [target, setTarget] = useState<UserSession | null>(null);
  const [reason, setReason] = useState("");

  const sessions = data ?? [];

  const submitRevoke = async () => {
    if (!user || !target || !canRevoke) return;
    await revoke
      .mutateAsync({
        id: user.id,
        sessionId: target.sessionId,
        reason: reason.trim() || undefined,
      })
      .catch(() => undefined);
    setTarget(null);
    setReason("");
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>登录会话</DialogTitle>
          <DialogDescription>
            {user?.displayName || user?.username} · 当前会话不可在此处下线。
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <Skeleton className="h-40 w-full rounded-lg" />
        ) : sessions.length === 0 ? (
          <div className="text-muted-foreground rounded-lg border border-dashed px-4 py-10 text-center text-xs">
            当前没有有效会话。
          </div>
        ) : (
          <div className="divide-border divide-y">
            {sessions.map((session) => (
              <div
                key={session.sessionId}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <Laptop className="size-4" />
                    {session.ip || "未知 IP"}
                    {session.current && <Badge>当前会话</Badge>}
                  </p>
                  <p className="text-muted-foreground mt-1 font-mono text-[10px]">
                    {session.sessionId}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    最近活跃 {session.lastActiveAt ? new Date(session.lastActiveAt).toLocaleString() : "-"}
                  </p>
                </div>
                {!session.current && canRevoke ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setTarget(session);
                      setReason("");
                    }}
                  >
                    <ShieldOff className="size-3.5" />
                    下线该会话
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        )}

        {target && (
          <div className="space-y-2 rounded-lg border p-3">
            <p className="text-sm font-medium">
              下线会话 {target.ip || target.sessionId}
            </p>
            <Input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="下线原因（可选，会写入审计）"
              maxLength={200}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setTarget(null)}>
                取消
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={revoke.isPending}
                onClick={submitRevoke}
              >
                {revoke.isPending ? "处理中…" : "确认下线"}
              </Button>
            </div>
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
