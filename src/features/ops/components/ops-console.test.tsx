import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  status: vi.fn(),
  action: vi.fn(),
  permissions: ["ops:view", "ops:deploy"],
}));

vi.mock("@/hooks/use-permission", () => ({
  usePermission: () => ({
    hasPermission: (code: string) => h.permissions.includes(code),
  }),
}));

vi.mock("@/features/platform-agent/hooks/use-platform-agent", () => ({
  useOpsStatus: () => h.status(),
  useOpsAction: () => ({
    mutateAsync: h.action,
    isPending: false,
  }),
}));

import { OpsConsole } from "./ops-console";

const services = [
  { name: "gateway", container: "scm-gateway", state: "running", health: "UP" as const },
  { name: "product", container: "scm-product", state: "running", health: "UP" as const },
];

describe("OpsConsole", () => {
  beforeEach(() => {
    h.permissions = ["ops:view", "ops:deploy"];
    h.status.mockReset().mockReturnValue({
      data: { applied: false, services, output: [] },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    h.action.mockReset().mockResolvedValue({ applied: true, services: [], output: [] });
  });

  it("renders product-friendly service names and health", () => {
    render(<OpsConsole />);
    expect(screen.getByText("API 网关")).toBeInTheDocument();
    expect(screen.getByText("商品服务")).toBeInTheDocument();
    expect(screen.getAllByText("正常")).toHaveLength(2);
    expect(screen.queryByText("scm-gateway")).not.toBeInTheDocument();
  });

  it("previews an action before requiring confirmation", async () => {
    render(<OpsConsole />);
    fireEvent.click(screen.getAllByRole("button", { name: "重启" })[0]);

    await waitFor(() => expect(h.action).toHaveBeenCalledWith({
      action: "RESTART",
      services: ["gateway"],
      apply: false,
    }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/将按依赖顺序重启 1 个服务/)).toBeInTheDocument();
  });

  it("executes only after explicit confirmation", async () => {
    render(<OpsConsole />);
    fireEvent.click(screen.getAllByRole("button", { name: "重启" })[0]);
    await screen.findByRole("dialog");
    fireEvent.click(screen.getByRole("button", { name: "确认重启" }));

    await waitFor(() => expect(h.action).toHaveBeenLastCalledWith({
      action: "RESTART",
      services: ["gateway"],
      apply: true,
    }));
  });

  it("disables mutations without deployment permission", () => {
    h.permissions = ["ops:view"];
    render(<OpsConsole />);
    expect(screen.getAllByRole("button", { name: "重启" })[0]).toBeDisabled();
  });

  it("shows a safe status error", () => {
    h.status.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error("internal-secret"),
      refetch: vi.fn(),
    });
    render(<OpsConsole />);
    expect(screen.getByRole("alert")).toHaveTextContent("服务状态加载失败，请稍后重试");
    expect(screen.queryByText(/internal-secret/)).not.toBeInTheDocument();
  });
});
