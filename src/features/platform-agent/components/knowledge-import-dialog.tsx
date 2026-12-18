"use client";

import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";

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
import { Label } from "@/components/ui/label";
import type { KnowledgeUploadItem } from "@/lib/api/contracts/platform-agent";

import {
  useCreateKnowledgeImport,
  useKnowledgeImportStatus,
  useUploadKnowledgeDocuments,
} from "../hooks/use-platform-agent";

const ACCEPT = ".txt,.md,.markdown,.csv,.json,.html,.htm,.pdf,.docx,.xlsx,.xlsm";
const PERMISSIONS = ["employee", "finance", "manager", "admin"] as const;
const MAX_FILES = 20;
const MAX_TOTAL_BYTES = 20 * 1024 * 1024;

interface KnowledgeImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface Row {
  item: KnowledgeUploadItem;
  documentId: string;
}

/**
 * 导入分两步：批量上传先解析并预览，确认每个文件的 documentId 后才入库。
 * document_id + version 是覆盖写入的唯一键，所以这里不做「上传即入库」。
 */
export function KnowledgeImportDialog({ open, onOpenChange }: KnowledgeImportDialogProps) {
  const t = useTranslations("platformAgent.knowledgeImport");
  const upload = useUploadKnowledgeDocuments();
  const createImport = useCreateKnowledgeImport();

  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [localError, setLocalError] = useState<string | null>(null);
  const [version, setVersion] = useState("v1");
  const [department, setDepartment] = useState("general");
  const [permission, setPermission] = useState<string>("employee");
  const [jobId, setJobId] = useState<string | null>(null);

  const job = useKnowledgeImportStatus(jobId);
  const finished = job.data && ["succeeded", "partial", "failed"].includes(job.data.status);
  const staged = rows.filter((row) => row.item.staged_id);
  const rejected = rows.filter((row) => !row.item.staged_id);

  const reset = () => {
    setRows([]);
    setLocalError(null);
    setJobId(null);
    setVersion("v1");
    setDepartment("general");
    setPermission("employee");
    upload.reset();
    createImport.reset();
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleFiles = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (!files.length) return;
    if (files.length > MAX_FILES) {
      setLocalError(t("tooManyFiles", { max: MAX_FILES }));
      return;
    }
    const total = files.reduce((sum, file) => sum + file.size, 0);
    if (total > MAX_TOTAL_BYTES) {
      setLocalError(t("tooLarge"));
      return;
    }
    setLocalError(null);
    setRows([]);
    setJobId(null);
    upload.mutate(files, {
      onSuccess: (result) =>
        setRows(result.items.map((item) => ({
          item,
          documentId: item.suggested_document_id ?? "",
        }))),
    });
  };

  const submit = () => {
    const documents = staged.map((row) => ({
      stagedId: row.item.staged_id as string,
      documentId: row.documentId.trim() || undefined,
    }));
    if (!documents.length) return;
    createImport.mutate(
      { documents, version, department, permission },
      { onSuccess: (result) => setJobId(result.job_id) },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="knowledge-import-files">{t("choose")}</Label>
            <Input
              id="knowledge-import-files"
              ref={fileRef}
              type="file"
              multiple
              accept={ACCEPT}
              disabled={upload.isPending || Boolean(jobId)}
              onChange={(event) => handleFiles(event.target.files)}
            />
            <p className="text-muted-foreground text-[11px]">{t("dropHint")}</p>
          </div>

          {localError ? (
            <p className="flex items-center gap-2 text-[12px] text-[var(--status-danger)]">
              <AlertCircle className="size-3.5" /> {localError}
            </p>
          ) : null}

          {upload.isPending ? (
            <p className="text-muted-foreground flex items-center gap-2 text-[12px]">
              <LoaderCircle className="size-3.5 animate-spin" /> {t("uploading")}
            </p>
          ) : null}

          {upload.isError ? (
            <p className="flex items-center gap-2 text-[12px] text-[var(--status-danger)]">
              <AlertCircle className="size-3.5" /> {t("error")}
            </p>
          ) : null}

          {rows.length ? (
            <div className="space-y-3 rounded-md border border-[var(--color-border-secondary)] p-3">
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <Badge variant="secondary">
                  {t("summary", { accepted: staged.length, rejected: rejected.length })}
                </Badge>
                {staged.some((row) => row.item.truncated) ? (
                  <Badge variant="outline">{t("truncated")}</Badge>
                ) : null}
              </div>

              <ul className="space-y-2">
                {rows.map((row) => (
                  <li
                    key={row.item.staged_id ?? row.item.filename}
                    className="space-y-1 rounded border border-[var(--color-border-secondary)] px-2 py-1.5"
                  >
                    <div className="flex items-center gap-2 text-[11px]">
                      {row.item.staged_id ? (
                        <CheckCircle2 className="size-3.5" />
                      ) : (
                        <AlertCircle className="size-3.5 text-[var(--status-danger)]" />
                      )}
                      <span className="font-medium">{row.item.filename}</span>
                      {row.item.staged_id ? (
                        <span className="text-muted-foreground">
                          {t("chunkSummary", {
                            count: row.item.chunk_count ?? 0,
                            characters: row.item.characters ?? 0,
                          })}
                        </span>
                      ) : (
                        <span className="text-[var(--status-danger)]">
                          {row.item.error_code ?? t("error")}
                        </span>
                      )}
                    </div>
                    {row.item.staged_id ? (
                      <div className="flex items-center gap-2">
                        <Label
                          htmlFor={`knowledge-import-id-${row.item.staged_id}`}
                          className="text-[10px]"
                        >
                          {t("documentId")}
                        </Label>
                        <Input
                          id={`knowledge-import-id-${row.item.staged_id}`}
                          className="h-7 flex-1 text-[11px]"
                          value={row.documentId}
                          disabled={Boolean(jobId)}
                          onChange={(event) => {
                            const next = event.target.value;
                            const target = row.item.staged_id;
                            setRows((current) =>
                              current.map((item) =>
                                item.item.staged_id === target
                                  ? { ...item, documentId: next }
                                  : item,
                              ),
                            );
                          }}
                        />
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="knowledge-import-version">{t("version")}</Label>
                  <Input
                    id="knowledge-import-version"
                    value={version}
                    onChange={(event) => setVersion(event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="knowledge-import-department">{t("department")}</Label>
                  <Input
                    id="knowledge-import-department"
                    value={department}
                    onChange={(event) => setDepartment(event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="knowledge-import-permission">{t("permission")}</Label>
                  <select
                    id="knowledge-import-permission"
                    className="border-input bg-background h-9 w-full rounded-md border px-3 text-[13px]"
                    value={permission}
                    onChange={(event) => setPermission(event.target.value)}
                  >
                    {PERMISSIONS.map((item) => (
                      <option key={item} value={item}>
                        {t(`permissionOption.${item}`)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ) : null}

          {job.data ? (
            <div className="space-y-2 rounded-md border border-[var(--color-border-secondary)] p-3">
              <div className="flex items-center gap-2 text-[12px]">
                {finished && job.data.status !== "failed" ? (
                  <CheckCircle2 className="size-3.5" />
                ) : finished ? (
                  <AlertCircle className="size-3.5" />
                ) : (
                  <LoaderCircle className="size-3.5 animate-spin" />
                )}
                <span>
                  {t(`status.${job.data.status}`, {
                    completed: job.data.completed,
                    total: job.data.total,
                  })}
                </span>
              </div>
              <ul className="space-y-1">
                {job.data.items.map((item) => (
                  <li key={`${item.document_id}-${item.version}`} className="text-[11px]">
                    <span className="font-medium">{item.document_id}</span>
                    <span className="text-muted-foreground ml-2">
                      {item.status === "succeeded"
                        ? t("itemOk", { count: item.chunk_count })
                        : item.error_code ?? t("itemPending")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={reset} disabled={upload.isPending}>
            {t("reset")}
          </Button>
          {finished ? (
            <Button type="button" onClick={() => onOpenChange(false)}>
              {t("close")}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={submit}
              disabled={!staged.length || createImport.isPending || Boolean(jobId)}
            >
              {jobId ? t("importing") : createImport.isPending ? t("submitting") : t("submit")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
