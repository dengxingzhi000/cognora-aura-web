import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import messages from "../../../../messages/en-US.json";

const h = vi.hoisted(() => ({
  permissions: [] as string[],
  documents: [] as Array<Record<string, unknown>>,
  detail: undefined as Record<string, unknown> | undefined,
  deleteDocument: vi.fn(),
  chunkPreview: vi.fn(),
  previewResult: undefined as Record<string, unknown> | undefined,
}));

vi.mock("@/hooks/use-permission", () => ({
  usePermission: () => ({
    hasPermission: (code: string) => h.permissions.includes(code),
  }),
}));

vi.mock("../hooks", () => ({
  useWorkflows: () => ({ data: { workflows: [] }, isLoading: false, isError: false }),
  useRunWorkflow: () => ({ isPending: false, error: null, data: undefined, mutateAsync: vi.fn() }),
  useKnowledgeDocuments: () => ({
    data: { records: h.documents, total: h.documents.length },
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useKnowledgeDocument: () => ({
    data: h.detail,
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useCreateKnowledgeDocument: () => ({ isPending: false, error: null, mutateAsync: vi.fn() }),
  usePreviewKnowledgeDocument: () => ({
    isPending: false,
    error: null,
    data: h.previewResult,
    mutateAsync: h.chunkPreview,
    reset: vi.fn(),
  }),
  useDeleteKnowledgeDocument: () => ({
    isPending: false,
    error: null,
    mutateAsync: h.deleteDocument,
    reset: vi.fn(),
  }),
  useSearchKnowledge: () => ({ isPending: false, error: null, data: undefined }),
}));

import { WorkflowKnowledgePanel } from "./workflow-knowledge-panel";

const document = {
  document_id: "finance-policy",
  version: "v1",
  department: "finance",
  permission: "finance",
  chunk_count: 2,
  created_at: "2026-12-10T08:00:00Z",
};

const detail = {
  ...document,
  char_count: 15,
  text: "报销需要审批\n\n差旅需要发票",
  chunks: [
    { chunk_id: 0, char_count: 6, text: "报销需要审批" },
    { chunk_id: 1, char_count: 6, text: "差旅需要发票" },
  ],
};

const renderPanel = () =>
  render(
    <NextIntlClientProvider locale="en-US" messages={messages}>
      <WorkflowKnowledgePanel />
    </NextIntlClientProvider>,
  );

async function openPreview() {
  renderPanel();
  await userEvent.click(screen.getByRole("button", { name: /Workflows and knowledge/ }));
  await userEvent.click(await screen.findByRole("button", { name: /finance-policy/ }));
  return screen.findByRole("dialog");
}

describe("WorkflowKnowledgePanel knowledge preview", () => {
  beforeEach(() => {
    h.permissions = ["agent:knowledge:view", "agent:knowledge:search"];
    h.documents = [document];
    h.detail = detail;
    h.deleteDocument = vi.fn().mockResolvedValue(undefined);
    h.chunkPreview = vi.fn().mockResolvedValue(undefined);
    h.previewResult = undefined;
  });

  it("shows the stored chunks and filters them in place", async () => {
    const dialog = await openPreview();

    expect(within(dialog).getByText("报销需要审批")).toBeInTheDocument();
    expect(within(dialog).getByText("差旅需要发票")).toBeInTheDocument();
    expect(within(dialog).getByText("2 of 2 chunks matched")).toBeInTheDocument();

    await userEvent.type(within(dialog).getByLabelText("Filter within document"), "差旅");

    expect(within(dialog).queryByText("报销需要审批")).not.toBeInTheDocument();
    expect(within(dialog).getByText("1 of 2 chunks matched")).toBeInTheDocument();
  });

  it("prefills the ingest form when editing a previewed document", async () => {
    h.permissions = ["agent:knowledge:view", "agent:knowledge:manage"];
    const dialog = await openPreview();

    await userEvent.click(within(dialog).getByRole("button", { name: "Edit" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Update knowledge document")).toBeInTheDocument();
    expect(screen.getByLabelText("Document text")).toHaveValue(detail.text);
    expect(screen.getByLabelText("Document ID")).toBeDisabled();
    expect(screen.getByLabelText("Version")).toBeDisabled();
  });

  it("previews chunking before ingesting pasted text", async () => {
    h.permissions = ["agent:knowledge:view", "agent:knowledge:manage"];
    h.previewResult = {
      chunk_count: 4,
      characters: 1200,
      chunks: [{ chunk_id: 0, characters: 500, text: "第一段预览" }],
    };
    renderPanel();
    await userEvent.click(screen.getByRole("button", { name: /Workflows and knowledge/ }));

    await userEvent.type(screen.getByLabelText("Document text"), "报销需要审批");
    await userEvent.click(screen.getByRole("button", { name: "Preview chunks" }));

    await waitFor(() =>
      expect(h.chunkPreview).toHaveBeenCalledWith({ text: "报销需要审批", limit: 3 }),
    );
    expect(screen.getByText("4 chunks · 1200 chars")).toBeInTheDocument();
    expect(screen.getByText("第一段预览")).toBeInTheDocument();
  });

  it("deletes a version only after the inline confirmation", async () => {
    h.permissions = ["agent:knowledge:view", "agent:knowledge:delete"];
    const dialog = await openPreview();

    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(within(dialog).getByText(/Delete finance-policy@v1/)).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: "Delete document" }));

    await waitFor(() =>
      expect(h.deleteDocument).toHaveBeenCalledWith({
        documentId: "finance-policy",
        version: "v1",
      }),
    );
  });
});
