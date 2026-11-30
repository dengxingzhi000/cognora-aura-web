"use client";

import { useEffect, useState } from "react";
import { Download, Upload } from "lucide-react";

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
import { usePermission } from "@/hooks/use-permission";
import {
  useDownloadImportTemplate,
  useExportUsers,
  useImportUsers,
} from "../../hooks";
import { saveBlob } from "../../lib/csv";
import type { PageParams, UserImportSummary } from "../../types";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const today = () => {
  const date = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
};

interface UserImportDialogProps {
  open: boolean;
  onClose: () => void;
}

export function UserImportDialog({ open, onClose }: UserImportDialogProps) {
  const template = useDownloadImportTemplate();
  const importUsers = useImportUsers();
  const { hasPermission } = usePermission();
  const canDownloadTemplate = hasPermission("system:user:import:template");
  const [file, setFile] = useState<File | null>(null);
  const [dryRun, setDryRun] = useState(false);
  const [localError, setLocalError] = useState("");
  const [result, setResult] = useState<UserImportSummary | null>(null);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setDryRun(false);
      setLocalError("");
      setResult(null);
    }
  }, [open]);

  const selectFile = (next?: File) => {
    setLocalError("");
    setResult(null);
    if (!next) {
      setFile(null);
      return;
    }
    if (next.size > MAX_FILE_SIZE) {
      setFile(null);
      setLocalError("文件不能超过 5MB");
      return;
    }
    setFile(next);
  };

  const downloadTemplate = async () => {
    const blob = await template.mutateAsync().catch(() => null);
    if (blob) saveBlob(blob, "user-import-template.csv");
  };

  const submit = async () => {
    if (!file) return;
    const next = await importUsers
      .mutateAsync({ file, dryRun })
      .catch(() => null);
    if (next) setResult(next);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>CSV 导入用户</DialogTitle>
          <DialogDescription>
            单次最多 500 行、5MB。UTF-8 BOM CSV；建议先下载模板并仅做预校验。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {canDownloadTemplate ? (
              <Button
                variant="outline"
                size="sm"
                disabled={template.isPending}
                onClick={downloadTemplate}
              >
                <Download className="size-3.5" />
                {template.isPending ? "下载中…" : "下载模板"}
              </Button>
            ) : null}
            <Input
              type="file"
              accept=".csv,text/csv"
              className="h-9 flex-1 text-xs"
              onChange={(event) => selectFile(event.target.files?.[0])}
            />
          </div>
          {localError && <p className="text-destructive text-xs">{localError}</p>}
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={dryRun}
              onCheckedChange={(checked) => setDryRun(checked === true)}
            />
            仅预校验，不写入数据
          </label>

          {result && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Badge variant="secondary">总行数 {result.total}</Badge>
                <Badge variant="success">成功 {result.created}</Badge>
                <Badge variant={result.failed > 0 ? "destructive" : "outline"}>
                  失败 {result.failed}
                </Badge>
              </div>
              {result.errors.length > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-lg border">
                  {result.errors.map((error) => (
                    <div
                      key={`${error.rowNumber}-${error.username ?? ""}`}
                      className="flex items-start justify-between gap-3 border-b px-3 py-2 text-xs last:border-b-0"
                    >
                      <span>
                        第 {error.rowNumber} 行
                        {error.username ? ` · ${error.username}` : ""}
                      </span>
                      <span className="text-muted-foreground text-right">
                        {error.message || "该行未能导入"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {result ? "关闭" : "取消"}
          </Button>
          {!result && (
            <Button
              disabled={!file || importUsers.isPending}
              onClick={submit}
            >
              <Upload className="size-3.5" />
              {importUsers.isPending ? "导入中…" : dryRun ? "开始校验" : "开始导入"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface UserExportDialogProps {
  open: boolean;
  params?: PageParams;
  onClose: () => void;
}

export function UserExportDialog({ open, params, onClose }: UserExportDialogProps) {
  const exportUsers = useExportUsers();
  const [includeSensitive, setIncludeSensitive] = useState(false);

  useEffect(() => {
    if (!open) setIncludeSensitive(false);
  }, [open]);

  const submit = async () => {
    const blob = await exportUsers
      .mutateAsync({ params, includeSensitive })
      .catch(() => null);
    if (blob) {
      saveBlob(blob, `users-${today()}.csv`);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>导出用户 CSV</DialogTitle>
          <DialogDescription>
            最多 10000 行，导出当前筛选条件。默认脱敏；需要完整敏感信息时可申请导出权限。
          </DialogDescription>
        </DialogHeader>

        <label className="flex items-start gap-2 text-sm">
          <Checkbox
            checked={includeSensitive}
            onCheckedChange={(checked) => setIncludeSensitive(checked === true)}
          />
          <span>
            导出完整敏感字段
            <span className="text-muted-foreground mt-0.5 block text-xs">
              包含身份证号、手机号与邮箱原文；没有相应导出权限时无法导出。
            </span>
          </span>
        </label>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button disabled={exportUsers.isPending} onClick={submit}>
            <Download className="size-3.5" />
            {exportUsers.isPending ? "导出中…" : "导出 CSV"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
