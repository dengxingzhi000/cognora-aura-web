import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import messages from "../../../../messages/en-US.json";
import type { UnifiedTask } from "@/lib/api/contracts/platform-agent";
import { TaskStatusOverview } from "./task-status-overview";

const tasks: UnifiedTask[] = [
  { id: "1", tenantId: "t1", userId: "u1", agentType: "ENTERPRISE", status: "RUNNING" },
  { id: "2", tenantId: "t1", userId: "u1", agentType: "ENTERPRISE", status: "WAITING_APPROVAL" },
  { id: "3", tenantId: "t1", userId: "u1", agentType: "WORKFLOW", status: "COMPLETED" },
  { id: "4", tenantId: "t1", userId: "u1", agentType: "BROWSER", status: "FAILED" },
];

describe("TaskStatusOverview", () => {
  it("renders the current page distribution with accessible counts", () => {
    render(
      <NextIntlClientProvider locale="en-US" messages={messages}>
        <TaskStatusOverview tasks={tasks} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole("heading", { name: "Current page status distribution" })).toBeInTheDocument();
    expect(screen.getByText("4 records on this page")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Current page status distribution" })).toBeInTheDocument();
    expect(screen.getByText("Running")).toBeInTheDocument();
    expect(screen.getByText("Waiting for approval")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("Failed")).toBeInTheDocument();
  });

  it("renders nothing for an empty page", () => {
    const { container } = render(
      <NextIntlClientProvider locale="en-US" messages={messages}>
        <TaskStatusOverview tasks={[]} />
      </NextIntlClientProvider>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
