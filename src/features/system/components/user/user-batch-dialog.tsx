"use client";

import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBatchUserOperation, useDeptList, useRoleList } from "../../hooks";
import { flattenDeptOptions } from "../../lib/dept-options";
import type { BatchUserMode, BatchUserResult } from "../../types";

const TITLES: Record<BatchUserMode, string> = {
  enable: "批量启用用户",
  disable: "批量禁用用户",
  delete: "批量删除用户",
  "transfer-dept": "批量调整部门",
  "grant-roles": "批量授予角色",
};

const DESCRIPTIONS: Record<BatchUserMode, string> = {
  enable: "启用后会清空锁定信息与登录失败次数。",
  disable: "禁用后阻止新的登录，已有会话不会自动退出。",
  delete: "删除不可恢复；不能删除自己或内置管理员。",
  "transfer-dept": "将选中的用户统一调整到目标部门。",
  "grant-roles": "为选中的用户重新设置角色；原有角色会被替换，逐行返回成功或失败。",
};

const FAILURE_HINTS: Record<BatchUserMode, string> = {
  enable: "部分用户启用失败",
  disable: "部分用户禁用失败",
  delete: "部分用户删除失败",
  "transfer-dept": "部分用户调岗失败",
  "grant-roles": "部分用户授权失败",
};

interface UserBatchDialogProps {
  open: boolean;
  mode: BatchUserMode | null;
  ids: string[];
  onClose: () => void;
  onCompleted: () => void;
}

export function UserBatchDialog({
  open,
  mode,
  ids,
  onClose,
  onCompleted,
}: UserBatchDialogProps) {
  const batch = useBatchUserOperation();
  const { data: depts } = useDeptList();
  const { data: roles } = useRoleList();
  const [deptId, setDeptId] = useState("");
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<BatchUserResult | null>(null);

  const deptOptions = useMemo(() => flattenDeptOptions(depts ?? []), [depts]);

  useEffect(() => {
    if (!open) {
      setDeptId("");
      setRoleIds([]);
      setReason("");
      setResult(null);
    }
  }, [open]);

  useEffect(() => {
    setResult(null);
  }, [mode]);

  if (!mode) return null;

  const needsDept = mode === "transfer-dept";
  const needsRoles = mode === "grant-roles";
  const needsReason = mode === "disable" || mode === "delete";
  const disabled =
    batch.isPending ||
    (needsDept && !deptId) ||
    (needsRoles && roleIds.length === 0) ||
    (needsReason && !reason.trim()) ||
    ids.length === 0;

  const submit = async () => {
    const next = await batch
      .mutateAsync({
        mode,
        ids,
        options: {
          deptId: needsDept ? deptId : undefined,
          roleIds: needsRoles ? roleIds : undefined,
          reason: needsReason ? reason.trim() : undefined,
        },
      })
      .catch(() => null);
    if (next) setResult(next);
  };

  const toggleRole = (roleId: string, checked: boolean) => {
    setRoleIds((current) =>
      checked ? [...current, roleId] : current.filter((id) => id !== roleId)
    );
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{TITLES[mode]}</DialogTitle>
          <DialogDescription>
            {DESCRIPTIONS[mode]} 本次选中 {ids.length} 个用户。
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <Badge variant="secondary">总计 {result.total}</Badge>
              <Badge variant="success">成功 {result.succeeded}</Badge>
              <Badge variant={result.failed > 0 ? "destructive" : "outline"}>
                失败 {result.failed}
              </Badge>
            </div>
            {result.failed > 0 ? (
              <div>
                <p className="mb-1 text-xs font-medium">{FAILURE_HINTS[mode]}</p>
                <div className="max-h-40 overflow-y-auto rounded-lg border">
                  {result.results
                    .filter((row) => !row.success)
                    .map((row) => (
                      <div
                        key={row.userId}
                        className="flex items-start justify-between gap-3 border-b px-3 py-2 text-xs last:border-b-0"
                      >
                        <span className="font-mono">{row.userId}</span>
                        <span className="text-muted-foreground text-right">
                          {row.message || "该用户未能处理"}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-xs">所有选中用户均已处理成功。</p>
            )}
          </div>
        ) : (
          <>
            {needsDept && (
              <Select value={deptId || undefined} onValueChange={setDeptId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="选择目标部门" />
                </SelectTrigger>
                <SelectContent>
                  {deptOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {needsRoles && (
              <ScrollArea className="h-40 rounded-lg border p-2">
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
                      <span className="text-muted-foreground text-xs">{role.code}</span>
                    </label>
                  ))
                )}
              </ScrollArea>
            )}

            {needsReason && (
              <Input
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={mode === "delete" ? "请输入删除原因" : "请输入禁用原因"}
                maxLength={200}
              />
            )}
          </>
        )}

        <DialogFooter>
          {result ? (
            <>
              <Button variant="outline" onClick={onClose}>
                关闭
              </Button>
              <Button onClick={onCompleted}>完成</Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={onClose}>
                取消
              </Button>
              <Button
                variant={mode === "delete" ? "destructive" : "default"}
                disabled={disabled}
                onClick={submit}
              >
                {batch.isPending ? "处理中…" : "确认执行"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
