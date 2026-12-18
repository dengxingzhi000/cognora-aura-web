"use client";

import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Eye,
  FileText,
  LoaderCircle,
  PencilLine,
  Play,
  RotateCw,
  Search,
  Trash2,
  Upload,
  Workflow,
} from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import { PLATFORM_AGENT_PERMISSIONS } from "@/lib/api/contracts/platform-agent";
import {
  useCreateKnowledgeDocument,
  useDeleteKnowledgeDocument,
  useKnowledgeDocument,
  useKnowledgeDocuments,
  usePreviewKnowledgeDocument,
  useRunWorkflow,
  useSearchKnowledge,
  useWorkflows,
} from "../hooks";
import { formatAgentTime, formatAgentValue } from "../lib/browser-task";
import { AgentError, AgentJson, AgentLoading } from "./agent-feedback";
import { KnowledgeImportDialog } from "./knowledge-import-dialog";

const PAGE_SIZE = 10;

interface DocumentKey {
  documentId: string;
  version: string;
}

function parseJsonObject(value: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(value.trim() || "{}");
    if (parsed === null || Array.isArray(parsed) || typeof parsed !== "object") return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Mark the filter keyword inside a chunk without breaking the surrounding text. */
function highlightKeyword(text: string, keyword: string): ReactNode {
  const needle = keyword.trim();
  if (!needle) return text;
  const haystack = text.toLowerCase();
  const target = needle.toLowerCase();
  const parts: ReactNode[] = [];
  let cursor = 0;
  let index = haystack.indexOf(target);
  while (index >= 0) {
    if (index > cursor) parts.push(text.slice(cursor, index));
    parts.push(
      <mark
        key={`${index}-${parts.length}`}
        className="bg-[var(--color-warning-soft)] text-[var(--color-warning-text)] rounded px-0.5"
      >
        {text.slice(index, index + target.length)}
      </mark>,
    );
    cursor = index + target.length;
    index = haystack.indexOf(target, cursor);
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts.length ? parts : text;
}

function documentKeyOf(item: { document_id: string; version: string }): DocumentKey {
  return { documentId: item.document_id, version: item.version };
}

export function WorkflowKnowledgePanel() {
  const t = useTranslations("platformAgent");
  const { hasPermission } = usePermission();
  const canViewWorkflows = hasPermission(PLATFORM_AGENT_PERMISSIONS.workflowsView);
  const canRunWorkflow = hasPermission(PLATFORM_AGENT_PERMISSIONS.workflowsRun);
  const canViewKnowledge = hasPermission(PLATFORM_AGENT_PERMISSIONS.knowledgeView);
  const canManageKnowledge = hasPermission(PLATFORM_AGENT_PERMISSIONS.knowledgeManage);
  const canSearchKnowledge = hasPermission(PLATFORM_AGENT_PERMISSIONS.knowledgeSearch);
  const canDeleteKnowledge = hasPermission(PLATFORM_AGENT_PERMISSIONS.knowledgeDelete);
  const [open, setOpen] = useState(false);
  const [selectedWorkflow, setSelectedWorkflow] = useState("");
  const [workflowInput, setWorkflowInput] = useState("{}");
  const [workflowFormError, setWorkflowFormError] = useState<string | null>(null);
  const [document, setDocument] = useState({
    documentId: "",
    text: "",
    department: "",
    permission: "",
    version: "",
  });
  const [documentFormError, setDocumentFormError] = useState<string | null>(null);
  const [documentSaved, setDocumentSaved] = useState<"created" | "updated" | null>(null);
  const [editing, setEditing] = useState<DocumentKey | null>(null);
  const [documentPage, setDocumentPage] = useState(1);
  const [previewTarget, setPreviewTarget] = useState<DocumentKey | null>(null);
  const [previewFilter, setPreviewFilter] = useState("");
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [topK, setTopK] = useState("5");
  const [searchFormError, setSearchFormError] = useState<string | null>(null);
  const ingestRef = useRef<HTMLDivElement>(null);
  const [importOpen, setImportOpen] = useState(false);

  const workflows = useWorkflows({ enabled: open && canViewWorkflows });
  const runWorkflow = useRunWorkflow();
  const documents = useKnowledgeDocuments(
    { limit: PAGE_SIZE, offset: (documentPage - 1) * PAGE_SIZE },
    { enabled: open && canViewKnowledge },
  );
  const createDocument = useCreateKnowledgeDocument();
  const chunkPreview = usePreviewKnowledgeDocument();
  const deleteDocument = useDeleteKnowledgeDocument();
  const preview = useKnowledgeDocument(previewTarget, {
    enabled: open && canViewKnowledge && previewTarget !== null,
  });
  const searchKnowledge = useSearchKnowledge();
  const workflowCatalog = workflows.data?.workflows ?? [];
  const workflowName = selectedWorkflow || workflowCatalog[0]?.name || "";
  const activeWorkflow = workflowCatalog.find((item) => item.name === workflowName);
  const documentRecords = documents.data?.records ?? documents.data?.documents ?? [];
  const documentTotal = documents.data?.total ?? 0;
  const documentPageCount = Math.max(1, Math.ceil(documentTotal / PAGE_SIZE));
  const searchResults = searchKnowledge.data?.hits ?? searchKnowledge.data?.results ?? [];
  const previewDocument = preview.data;
  const filteredChunks = useMemo(() => {
    const chunks = previewDocument?.chunks ?? [];
    const keyword = previewFilter.trim().toLowerCase();
    if (!keyword) return chunks;
    return chunks.filter((chunk) => chunk.text.toLowerCase().includes(keyword));
  }, [previewDocument, previewFilter]);

  const submitWorkflow = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setWorkflowFormError(null);
    if (!workflowName || !activeWorkflow?.runnable || !canRunWorkflow || runWorkflow.isPending) return;
    const input = parseJsonObject(workflowInput);
    if (!input) {
      setWorkflowFormError(t("errors.jsonObjectRequired"));
      return;
    }
    try {
      await runWorkflow.mutateAsync({ name: workflowName, input });
    } catch {
      // The mutation error is rendered below the form.
    }
  };

  const closePreview = () => {
    setPreviewTarget(null);
    setPreviewFilter("");
    setDeleteArmed(false);
    setCopied(false);
    deleteDocument.reset();
  };

  const openPreview = (target: DocumentKey) => {
    setPreviewFilter("");
    setDeleteArmed(false);
    setCopied(false);
    setPreviewTarget(target);
  };

  const copyDocumentText = async () => {
    if (!previewDocument?.text) return;
    try {
      await navigator.clipboard.writeText(previewDocument.text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const startEditing = () => {
    if (!previewDocument || !canManageKnowledge) return;
    setDocument({
      documentId: previewDocument.document_id,
      text: previewDocument.text,
      department: previewDocument.department ?? "",
      permission: previewDocument.permission ?? "",
      version: previewDocument.version,
    });
    setEditing({ documentId: previewDocument.document_id, version: previewDocument.version });
    setDocumentFormError(null);
    setDocumentSaved(null);
    closePreview();
    window.requestAnimationFrame(() => {
      ingestRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };

  const cancelEditing = () => {
    setEditing(null);
    setDocument({ documentId: "", text: "", department: "", permission: "", version: "" });
    setDocumentFormError(null);
    setDocumentSaved(null);
  };

  const confirmDelete = async () => {
    if (!previewTarget) return;
    try {
      await deleteDocument.mutateAsync(previewTarget);
      closePreview();
      if (documentRecords.length === 1 && documentPage > 1) {
        setDocumentPage((value) => value - 1);
      }
    } catch {
      // The mutation error is rendered inside the dialog.
    }
  };

  const submitDocument = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDocumentFormError(null);
    setDocumentSaved(null);
    if (!document.documentId.trim() || !document.text.trim()) {
      setDocumentFormError(t("errors.requiredFields"));
      return;
    }
    if (!canManageKnowledge || createDocument.isPending) return;
    try {
      await createDocument.mutateAsync({
        documentId: document.documentId.trim(),
        text: document.text.trim(),
        department: document.department.trim() || undefined,
        permission: document.permission.trim() || undefined,
        version: document.version.trim() || undefined,
      });
      const saved = editing ? "updated" : "created";
      setEditing(null);
      setDocument({ documentId: "", text: "", department: "", permission: "", version: "" });
      chunkPreview.reset();
      setDocumentPage(1);
      setDocumentSaved(saved);
    } catch {
      // The mutation error is rendered below the form.
    }
  };

  /** 只算分片，不写库；入库前用来确认切分粒度。 */
  const submitChunkPreview = async () => {
    const text = document.text.trim();
    if (!text || !canManageKnowledge || chunkPreview.isPending) return;
    try {
      await chunkPreview.mutateAsync({ text, limit: 3 });
    } catch {
      // The mutation error is rendered below the form.
    }
  };

  const updateDocumentText = (text: string) => {
    setDocument((value) => ({ ...value, text }));
    if (chunkPreview.data || chunkPreview.error) chunkPreview.reset();
  };

  const submitSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchFormError(null);
    if (!canSearchKnowledge || searchKnowledge.isPending) return;
    const query = searchQuery.trim();
    const parsedTopK = Number(topK);
    if (!query) {
      setSearchFormError(t("errors.searchRequired"));
      return;
    }
    if (!Number.isInteger(parsedTopK) || parsedTopK < 1 || parsedTopK > 20) {
      setSearchFormError(t("errors.invalidTopK"));
      return;
    }
    try {
      await searchKnowledge.mutateAsync({ query, top_k: parsedTopK });
    } catch {
      // The mutation error is rendered below the form.
    }
  };

  return (
    <section className="overflow-hidden rounded-lg border border-[var(--color-border-secondary)] bg-card">
      <button
        type="button"
        className="hover:bg-sunken/40 flex w-full items-center gap-3 px-4 py-3 text-left transition-colors"
        aria-expanded={open}
        aria-controls="platform-agent-workflow-knowledge-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="bg-[var(--color-primary-soft)] text-[var(--color-primary-text)] flex size-8 items-center justify-center rounded-md">
          <Workflow className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold">{t("workflowKnowledge.panelTitle")}</span>
          <span className="text-muted-foreground mt-0.5 block text-[10px]">{t("workflowKnowledge.panelDescription")}</span>
        </span>
        {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
      </button>

      {open ? (
        <div id="platform-agent-workflow-knowledge-panel" className="grid gap-4 border-t border-[var(--color-border-secondary)] p-4 xl:grid-cols-2">
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Workflow className="text-muted-foreground size-4" />
              <h3 className="text-[12px] font-semibold">{t("workflowKnowledge.workflowsTitle")}</h3>
            </div>
            {!canViewWorkflows ? (
              <p className="text-muted-foreground bg-sunken rounded-md px-3 py-2 text-[10px]">{t("permissions.workflowsViewRequired")}</p>
            ) : null}
            {canViewWorkflows && workflows.isLoading ? <AgentLoading rows={3} /> : null}
            {canViewWorkflows && workflows.isError ? (
              <AgentError error={workflows.error} onRetry={() => void workflows.refetch()} />
            ) : null}
            {canViewWorkflows && !workflows.isLoading && !workflows.isError && workflowCatalog.length === 0 ? (
              <p className="text-muted-foreground rounded-md border border-dashed border-[var(--color-border-strong)] px-3 py-5 text-center text-[11px]">{t("workflowKnowledge.noWorkflows")}</p>
            ) : null}
            {workflowCatalog.length ? (
              <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                {workflowCatalog.map((workflow) => (
                  <button
                    key={workflow.name}
                    type="button"
                    aria-pressed={workflowName === workflow.name}
                    disabled={!canRunWorkflow}
                    onClick={() => setSelectedWorkflow(workflow.name)}
                    className={cn(
                      "w-full rounded-md border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                      workflowName === workflow.name
                        ? "border-[var(--color-primary)]/40 bg-[var(--color-primary-soft)]"
                        : "border-[var(--color-border-secondary)] hover:bg-sunken",
                    )}
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-medium">{workflow.name}</span>
                      <Badge variant={workflow.runnable ? "success" : "secondary"}>
                        {workflow.runnable ? t("workflowKnowledge.runnable") : t("workflowKnowledge.notRunnable")}
                      </Badge>
                    </span>
                    <span className="text-muted-foreground mt-1 block text-[10px] leading-4">{workflow.description}</span>
                  </button>
                ))}
              </div>
            ) : null}

            {canViewWorkflows && activeWorkflow ? (
              <form className="space-y-3 border-t border-[var(--color-border-secondary)] pt-3" onSubmit={(event) => void submitWorkflow(event)}>
                {activeWorkflow.inputSchema !== undefined ? (
                  <AgentJson label={t("workflowKnowledge.inputSchema")} value={activeWorkflow.inputSchema} />
                ) : null}
                <div>
                  <Label htmlFor="agent-workflow-input" className="mb-1.5 text-[11px]">{t("workflowKnowledge.inputLabel")}</Label>
                  <Textarea
                    id="agent-workflow-input"
                    value={workflowInput}
                    rows={5}
                    spellCheck={false}
                    disabled={!canRunWorkflow}
                    className="font-mono text-[11px] leading-5"
                    onChange={(event) => setWorkflowInput(event.target.value)}
                  />
                </div>
                {!canRunWorkflow ? (
                  <p className="text-muted-foreground text-[10px]">{t("permissions.workflowsRunRequired")}</p>
                ) : null}
                {workflowFormError ? <p role="alert" className="text-[var(--color-error-text)] text-[11px]">{workflowFormError}</p> : null}
                {runWorkflow.error ? <AgentError error={runWorkflow.error} /> : null}
                <Button
                  type="submit"
                  size="sm"
                  disabled={!canRunWorkflow || !activeWorkflow.runnable || runWorkflow.isPending}
                >
                  {runWorkflow.isPending ? <LoaderCircle className="motion-safe:animate-spin" /> : <Play />}
                  {runWorkflow.isPending ? t("workflowKnowledge.running") : t("workflowKnowledge.run")}
                </Button>
                {runWorkflow.data ? (
                  <div className="space-y-2 rounded-md border border-[var(--color-border-secondary)] p-3">
                    <div className="flex flex-wrap items-center gap-2 text-[10px]">
                      <span className="font-mono">{runWorkflow.data.run_id}</span>
                      <Badge variant="secondary">{runWorkflow.data.status}</Badge>
                    </div>
                    <AgentJson label={t("workflowKnowledge.output")} value={runWorkflow.data.output} />
                  </div>
                ) : null}
              </form>
            ) : null}
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Database className="text-muted-foreground size-4" />
              <h3 className="text-[12px] font-semibold">{t("workflowKnowledge.knowledgeTitle")}</h3>
              {canManageKnowledge ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="ml-auto h-7 px-2 text-[11px]"
                  onClick={() => setImportOpen(true)}
                >
                  <Upload className="mr-1 size-3" />
                  {t("knowledgeImport.title")}
                </Button>
              ) : null}
            </div>
            {canManageKnowledge && importOpen ? (
              <KnowledgeImportDialog open onOpenChange={setImportOpen} />
            ) : null}

            <div ref={ingestRef}>
              {canManageKnowledge ? (
                <form className="space-y-3 rounded-md border border-[var(--color-border-secondary)] p-3" onSubmit={(event) => void submitDocument(event)}>
                  <div className="flex items-center gap-2">
                    <Upload className="text-muted-foreground size-3.5" />
                    <h4 className="text-[11px] font-semibold">
                      {editing ? t("workflowKnowledge.updateTitle") : t("workflowKnowledge.ingestTitle")}
                    </h4>
                  </div>
                  {editing ? (
                    <div className="border-[var(--color-warning)]/25 bg-[var(--color-warning-soft)] rounded-md border px-3 py-2">
                      <p className="text-[var(--color-warning-text)] text-[10px] leading-4">
                        {t("workflowKnowledge.editingBanner", { documentId: editing.documentId, version: editing.version })}
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="mt-1 h-6 px-2 text-[10px]"
                        onClick={cancelEditing}
                      >
                        {t("workflowKnowledge.cancelEdit")}
                      </Button>
                    </div>
                  ) : null}
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                    <div>
                      <Label htmlFor="agent-document-id" className="mb-1.5 text-[10px]">{t("workflowKnowledge.documentId")}</Label>
                      <Input id="agent-document-id" value={document.documentId} disabled={editing !== null} className="text-[11px]" onChange={(event) => setDocument((value) => ({ ...value, documentId: event.target.value }))} />
                    </div>
                    <div>
                      <Label htmlFor="agent-document-department" className="mb-1.5 text-[10px]">{t("workflowKnowledge.department")}</Label>
                      <Input id="agent-document-department" value={document.department} className="text-[11px]" onChange={(event) => setDocument((value) => ({ ...value, department: event.target.value }))} />
                    </div>
                    <div>
                      <Label htmlFor="agent-document-permission" className="mb-1.5 text-[10px]">{t("workflowKnowledge.permission")}</Label>
                      <Input id="agent-document-permission" value={document.permission} className="text-[11px]" onChange={(event) => setDocument((value) => ({ ...value, permission: event.target.value }))} />
                    </div>
                    <div>
                      <Label htmlFor="agent-document-version" className="mb-1.5 text-[10px]">{t("workflowKnowledge.version")}</Label>
                      <Input id="agent-document-version" value={document.version} disabled={editing !== null} className="text-[11px]" onChange={(event) => setDocument((value) => ({ ...value, version: event.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="agent-document-text" className="mb-1.5 text-[10px]">{t("workflowKnowledge.documentText")}</Label>
                    <Textarea id="agent-document-text" value={document.text} rows={editing ? 8 : 4} className="text-[11px]" onChange={(event) => updateDocumentText(event.target.value)} />
                  </div>
                  {editing ? (
                    <p className="text-muted-foreground text-[10px]">{t("workflowKnowledge.lockedKeyHint")}</p>
                  ) : null}
                  {documentFormError ? <p role="alert" className="text-[var(--color-error-text)] text-[11px]">{documentFormError}</p> : null}
                  {createDocument.error ? <AgentError error={createDocument.error} /> : null}
                  {documentSaved ? (
                    <p role="status" className="text-[var(--color-success-text)] text-[11px]">
                      {documentSaved === "updated" ? t("workflowKnowledge.documentUpdated") : t("workflowKnowledge.documentCreated")}
                    </p>
                  ) : null}
                  {chunkPreview.error ? <AgentError error={chunkPreview.error} /> : null}
                  {chunkPreview.data ? (
                    <div className="space-y-1.5 rounded-md border border-[var(--color-border-secondary)] px-3 py-2">
                      <p className="text-[10px] font-medium">
                        {t("workflowKnowledge.chunkPreviewSummary", {
                          count: chunkPreview.data.chunk_count,
                          characters: chunkPreview.data.characters,
                        })}
                      </p>
                      <ul className="space-y-1">
                        {chunkPreview.data.chunks.map((chunk) => (
                          <li key={chunk.chunk_id} className="bg-sunken text-muted-foreground rounded px-2 py-1 text-[10px] leading-4 break-words whitespace-pre-wrap">
                            <span className="mr-1.5 font-mono text-[9px] opacity-70">#{chunk.chunk_id}</span>
                            {chunk.text}
                          </li>
                        ))}
                      </ul>
                      <p className="text-muted-foreground text-[10px]">{t("workflowKnowledge.chunkPreviewHint")}</p>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit" size="sm" disabled={createDocument.isPending}>
                      {createDocument.isPending ? <LoaderCircle className="motion-safe:animate-spin" /> : <Upload />}
                      {createDocument.isPending
                        ? editing
                          ? t("workflowKnowledge.updating")
                          : t("workflowKnowledge.submitting")
                        : editing
                          ? t("workflowKnowledge.update")
                          : t("workflowKnowledge.ingest")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!document.text.trim() || chunkPreview.isPending || createDocument.isPending}
                      onClick={() => void submitChunkPreview()}
                    >
                      {chunkPreview.isPending ? <LoaderCircle className="motion-safe:animate-spin" /> : <FileText />}
                      {chunkPreview.isPending ? t("workflowKnowledge.chunkPreviewing") : t("workflowKnowledge.chunkPreview")}
                    </Button>
                  </div>
                </form>
              ) : (
                <p className="text-muted-foreground bg-sunken rounded-md px-3 py-2 text-[10px]">{t("permissions.knowledgeManageRequired")}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[11px] font-semibold">{t("workflowKnowledge.documentsTitle")}</h4>
                <Badge variant="secondary">{documentTotal}</Badge>
              </div>
              {!canViewKnowledge ? (
                <p className="text-muted-foreground bg-sunken rounded-md px-3 py-2 text-[10px]">{t("permissions.knowledgeViewRequired")}</p>
              ) : null}
              {canViewKnowledge && documents.isLoading ? <AgentLoading rows={2} /> : null}
              {canViewKnowledge && documents.isError ? (
                <AgentError error={documents.error} onRetry={() => void documents.refetch()} />
              ) : null}
              {canViewKnowledge && !documents.isLoading && !documents.isError && documentRecords.length === 0 ? (
                <p className="text-muted-foreground rounded-md border border-dashed border-[var(--color-border-strong)] px-3 py-4 text-center text-[11px]">{t("workflowKnowledge.noDocuments")}</p>
              ) : null}
              {documentRecords.map((item) => {
                const target = documentKeyOf(item);
                return (
                  <div
                    key={`${item.document_id}-${item.version}`}
                    className="border-[var(--color-border-secondary)] hover:border-[var(--color-border-strong)] flex items-stretch gap-1 rounded-md border transition-colors"
                  >
                    <button
                      type="button"
                      disabled={!canViewKnowledge}
                      onClick={() => openPreview(target)}
                      className="hover:bg-sunken/60 min-w-0 flex-1 rounded-l-md px-3 py-2 text-left transition-colors disabled:cursor-not-allowed"
                    >
                      <span className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-[11px] font-medium">{item.document_id}</span>
                        <Eye className="text-muted-foreground size-3 shrink-0" />
                      </span>
                      <span className="text-muted-foreground mt-0.5 block font-mono text-[9px] break-all">{item.version}</span>
                      <span className="text-muted-foreground mt-1 block text-[10px]">
                        {[item.department, item.permission, item.chunk_count, formatAgentTime(item.created_at)].filter((value) => value !== undefined && value !== null && value !== "" && value !== "-").join(" · ") || "-"}
                      </span>
                    </button>
                    {canDeleteKnowledge ? (
                      <div className="border-[var(--color-border-secondary)] flex items-center border-l px-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="text-muted-foreground hover:text-[var(--color-error-text)] size-7"
                          aria-label={t("workflowKnowledge.deleteDocument")}
                          onClick={() => {
                            openPreview(target);
                            setDeleteArmed(true);
                          }}
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {canViewKnowledge && documentTotal > PAGE_SIZE ? (
                <div className="flex items-center justify-end gap-2">
                  <Button size="icon" variant="ghost" className="size-7" aria-label={t("common.previous")} disabled={documentPage <= 1 || documents.isFetching} onClick={() => setDocumentPage((value) => value - 1)}>
                    <ChevronDown className="size-3 rotate-90" />
                  </Button>
                  <span className="text-muted-foreground text-[10px]">{t("tasks.page", { page: documentPage, pages: documentPageCount })}</span>
                  <Button size="icon" variant="ghost" className="size-7" aria-label={t("common.next")} disabled={documentPage >= documentPageCount || documents.isFetching} onClick={() => setDocumentPage((value) => value + 1)}>
                    <ChevronDown className="size-3 -rotate-90" />
                  </Button>
                </div>
              ) : null}
            </div>

            <form className="space-y-3 border-t border-[var(--color-border-secondary)] pt-3" onSubmit={(event) => void submitSearch(event)}>
              <div className="flex items-center gap-2">
                <BookOpen className="text-muted-foreground size-3.5" />
                <h4 className="text-[11px] font-semibold">{t("workflowKnowledge.searchTitle")}</h4>
              </div>
              {!canSearchKnowledge ? (
                <p className="text-muted-foreground bg-sunken rounded-md px-3 py-2 text-[10px]">{t("permissions.knowledgeSearchRequired")}</p>
              ) : null}
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <Label htmlFor="agent-knowledge-search" className="sr-only">{t("workflowKnowledge.searchTitle")}</Label>
                  <Input
                    id="agent-knowledge-search"
                    value={searchQuery}
                    disabled={!canSearchKnowledge}
                    placeholder={t("workflowKnowledge.searchPlaceholder")}
                    className="text-[11px]"
                    onChange={(event) => setSearchQuery(event.target.value)}
                  />
                </div>
                <div className="w-20">
                  <Label htmlFor="agent-knowledge-top-k" className="mb-1.5 text-[9px]">{t("workflowKnowledge.topK")}</Label>
                  <Input
                    id="agent-knowledge-top-k"
                    type="number"
                    min={1}
                    max={20}
                    value={topK}
                    disabled={!canSearchKnowledge}
                    className="text-[11px]"
                    onChange={(event) => setTopK(event.target.value)}
                  />
                </div>
                <Button type="submit" size="icon" className="size-9" aria-label={t("workflowKnowledge.search")} disabled={!canSearchKnowledge || !searchQuery.trim() || searchKnowledge.isPending}>
                  {searchKnowledge.isPending ? <LoaderCircle className="motion-safe:animate-spin" /> : <Search />}
                </Button>
              </div>
              {searchFormError ? <p role="alert" className="text-[var(--color-error-text)] text-[11px]">{searchFormError}</p> : null}
              {searchKnowledge.error ? <AgentError error={searchKnowledge.error} /> : null}
              {searchKnowledge.data ? (
                <div className="space-y-2">
                  <p className="text-muted-foreground text-[10px]">{t("workflowKnowledge.resultCount", { count: searchResults.length })}</p>
                  {searchResults.length === 0 ? (
                    <p className="text-muted-foreground rounded-md border border-dashed border-[var(--color-border-strong)] px-3 py-4 text-center text-[11px]">{t("workflowKnowledge.noResults")}</p>
                  ) : searchResults.map((hit, index) => (
                    <div key={`${hit.documentId ?? "hit"}-${index}`} className="rounded-md border border-[var(--color-border-secondary)] px-3 py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[11px] font-medium">{hit.title || hit.documentId || `${t("workflowKnowledge.result")} ${index + 1}`}</p>
                        {hit.score !== undefined ? <Badge variant="secondary">{hit.score}</Badge> : null}
                        {canViewKnowledge && typeof hit.documentId === "string" && typeof hit.version === "string" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="ml-auto h-6 px-2 text-[10px]"
                            onClick={() => openPreview({ documentId: hit.documentId as string, version: hit.version as string })}
                          >
                            <Eye className="size-3" />
                            {t("workflowKnowledge.openDocument")}
                          </Button>
                        ) : null}
                      </div>
                      {hit.documentId ? <p className="text-muted-foreground mt-0.5 font-mono text-[9px] break-all">{hit.documentId}</p> : null}
                      {hit.text || hit.content ? (
                        <p className="text-muted-foreground mt-1 text-[10px] leading-4 whitespace-pre-wrap">{hit.text || hit.content}</p>
                      ) : (
                        <pre className="bg-sunken mt-1 max-h-32 overflow-auto rounded p-2 text-[10px] whitespace-pre-wrap break-all">{formatAgentValue(hit)}</pre>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}
            </form>
          </section>
        </div>
      ) : null}

      <Dialog
        open={previewTarget !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) closePreview();
        }}
      >
        <DialogContent className="flex max-h-[85vh] flex-col gap-3 sm:max-w-3xl">
          <DialogHeader className="gap-1.5">
            <DialogTitle className="flex items-center gap-2 font-mono text-[13px]">
              <FileText className="size-4 shrink-0" />
              <span className="min-w-0 break-all">{previewTarget?.documentId}</span>
            </DialogTitle>
            <DialogDescription className="sr-only">
              {t("workflowKnowledge.documentPreview")}
            </DialogDescription>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary" className="font-mono">{previewTarget?.version}</Badge>
              {previewDocument?.permission ? <Badge variant="info">{previewDocument.permission}</Badge> : null}
              {previewDocument?.department ? <Badge variant="secondary">{previewDocument.department}</Badge> : null}
              {previewDocument ? (
                <span className="text-muted-foreground text-[10px]">
                  {t("workflowKnowledge.charCount", { count: previewDocument.char_count })}
                </span>
              ) : null}
              {previewDocument ? (
                <span className="text-muted-foreground text-[10px]">
                  {t("workflowKnowledge.chunkCount", { count: previewDocument.chunk_count })}
                </span>
              ) : null}
              {previewDocument?.created_at ? (
                <span className="text-muted-foreground font-mono text-[10px]">{formatAgentTime(previewDocument.created_at)}</span>
              ) : null}
            </div>
          </DialogHeader>

          {preview.isLoading ? <AgentLoading rows={3} /> : null}
          {preview.isError ? (
            <AgentError error={preview.error} onRetry={() => void preview.refetch()} />
          ) : null}

          {previewDocument ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1">
                  <Label htmlFor="agent-knowledge-preview-filter" className="sr-only">
                    {t("workflowKnowledge.previewFilter")}
                  </Label>
                  <Input
                    id="agent-knowledge-preview-filter"
                    value={previewFilter}
                    placeholder={t("workflowKnowledge.previewFilterPlaceholder")}
                    className="text-[11px]"
                    onChange={(event) => setPreviewFilter(event.target.value)}
                  />
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => void copyDocumentText()}>
                  {copied ? <Check /> : <Copy />}
                  {copied ? t("workflowKnowledge.copied") : t("workflowKnowledge.copy")}
                </Button>
                <Button type="button" size="icon" variant="outline" className="size-9" aria-label={t("common.refresh")} disabled={preview.isFetching} onClick={() => void preview.refetch()}>
                  {preview.isFetching ? <LoaderCircle className="motion-safe:animate-spin" /> : <RotateCw />}
                </Button>
                {canManageKnowledge ? (
                  <Button type="button" size="sm" variant="outline" onClick={startEditing}>
                    <PencilLine />
                    {t("workflowKnowledge.editDocument")}
                  </Button>
                ) : null}
                {canDeleteKnowledge ? (
                  <Button type="button" size="sm" variant="outline" className="text-[var(--color-error-text)]" onClick={() => setDeleteArmed(true)}>
                    <Trash2 />
                    {t("workflowKnowledge.deleteDocument")}
                  </Button>
                ) : null}
              </div>

              {deleteArmed ? (
                <div className="border-[var(--color-error)]/25 bg-[var(--color-error-soft)] space-y-2 rounded-md border px-3 py-2">
                  <p className="text-[var(--color-error-text)] text-[11px] leading-4">
                    {t("workflowKnowledge.deleteWarning", {
                      documentId: previewDocument.document_id,
                      version: previewDocument.version,
                      count: previewDocument.chunk_count,
                    })}
                  </p>
                  {deleteDocument.error ? <AgentError error={deleteDocument.error} /> : null}
                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" variant="destructive" disabled={deleteDocument.isPending} onClick={() => void confirmDelete()}>
                      {deleteDocument.isPending ? <LoaderCircle className="motion-safe:animate-spin" /> : <Trash2 />}
                      {deleteDocument.isPending ? t("workflowKnowledge.deleting") : t("workflowKnowledge.confirmDelete")}
                    </Button>
                    <Button type="button" size="sm" variant="outline" disabled={deleteDocument.isPending} onClick={() => setDeleteArmed(false)}>
                      {t("common.cancel")}
                    </Button>
                  </div>
                </div>
              ) : null}

              <div className="min-h-24 flex-1 space-y-2 overflow-y-auto pr-1">
                {previewDocument.chunks.length === 0 ? (
                  <p className="text-muted-foreground rounded-md border border-dashed border-[var(--color-border-strong)] px-3 py-4 text-center text-[11px]">
                    {t("workflowKnowledge.previewEmpty")}
                  </p>
                ) : filteredChunks.length === 0 ? (
                  <p className="text-muted-foreground rounded-md border border-dashed border-[var(--color-border-strong)] px-3 py-4 text-center text-[11px]">
                    {t("workflowKnowledge.previewNoMatch")}
                  </p>
                ) : filteredChunks.map((chunk) => (
                  <article key={chunk.chunk_id} className="rounded-md border border-[var(--color-border-secondary)] px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground font-mono text-[9px]">
                        {t("workflowKnowledge.chunkLabel", { index: chunk.chunk_id })}
                      </span>
                      <span className="text-muted-foreground text-[9px]">
                        {t("workflowKnowledge.chunkChars", { count: chunk.char_count })}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-5 break-words whitespace-pre-wrap">
                      {highlightKeyword(chunk.text, previewFilter)}
                    </p>
                  </article>
                ))}
              </div>

              <DialogFooter className="items-center justify-between gap-2 sm:justify-between">
                <p className="text-muted-foreground text-[10px]">
                  {t("workflowKnowledge.chunkMatch", { matched: filteredChunks.length, total: previewDocument.chunk_count })}
                </p>
                <Button type="button" size="sm" variant="ghost" onClick={closePreview}>
                  {t("common.close")}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
