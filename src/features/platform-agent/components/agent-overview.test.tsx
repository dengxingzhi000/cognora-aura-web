import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import messages from "../../../../messages/en-US.json";

const h = vi.hoisted(() => ({
  permissions: ["agent:capabilities:view", "agent:tasks:list", "agent:approvals:list"],
  capabilities: vi.fn(),
  tasks: vi.fn(),
  approvals: vi.fn(),
}));

vi.mock("@/hooks/use-permission", () => ({
  usePermission: () => ({
    hasPermission: (code: string) => h.permissions.includes(code),
  }),
}));

vi.mock("../hooks", () => ({
  useAgentCapabilities: h.capabilities,
  useUnifiedTasks: h.tasks,
  useUnifiedApprovals: h.approvals,
}));

import { AgentOverview } from "./agent-overview";

const renderOverview = () =>
  render(
    <NextIntlClientProvider locale="en-US" messages={messages}>
      <AgentOverview />
    </NextIntlClientProvider>,
  );

describe("AgentOverview", () => {
  beforeEach(() => {
    h.permissions = ["agent:capabilities:view", "agent:tasks:list", "agent:approvals:list"];
    h.capabilities.mockReturnValue({
      isSuccess: true,
      isLoading: false,
      data: { enterprise: { tools: ["scm.order.get", "knowledge.search"] } },
    });
    h.tasks.mockReturnValue({ isLoading: false, data: { total: 4 } });
    h.approvals.mockReturnValue({ isLoading: false, data: { total: 1 } });
  });

  it("renders runtime, task, approval and security metrics", () => {
    renderOverview();
    expect(screen.getByText("Runtime online")).toBeInTheDocument();
    expect(screen.getByText("2 tools available")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("Human approval")).toBeInTheDocument();
    expect(h.tasks).toHaveBeenCalledWith({ limit: 1 }, { enabled: true, polling: false });
    expect(h.approvals).toHaveBeenCalledWith({ limit: 1 }, { enabled: true, polling: false });
  });

  it("does not request protected metrics without permission", () => {
    h.permissions = [];
    renderOverview();
    expect(h.capabilities).toHaveBeenCalledWith({ enabled: false });
    expect(h.tasks).toHaveBeenCalledWith({ limit: 1 }, { enabled: false, polling: false });
    expect(h.approvals).toHaveBeenCalledWith({ limit: 1 }, { enabled: false, polling: false });
    expect(screen.getByText("Restricted")).toBeInTheDocument();
    expect(screen.queryByText("4")).not.toBeInTheDocument();
  });
});
