import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  generate: vi.fn(),
  permissions: ["agent:writing:use"],
}));

vi.mock("@/hooks/use-permission", () => ({
  usePermission: () => ({
    hasPermission: (code: string) => h.permissions.includes(code) || h.permissions.includes("*"),
  }),
}));

vi.mock("@/features/platform-agent/hooks/use-platform-agent", () => ({
  useAgentWriting: () => ({
    mutateAsync: h.generate,
    isPending: false,
  }),
}));

import { AiWritingField } from "./ai-writing-field";

function Harness({
  initialValue = "",
  title = "城市通勤双肩包",
}: {
  initialValue?: string;
  title?: string;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <AiWritingField
      aria-label="商品描述"
      value={value}
      onChange={setValue}
      context={{ title, category: "箱包", brand: "Aura" }}
      scene="PRODUCT_DESCRIPTION"
      maxLength={500}
    />
  );
}

describe("AiWritingField", () => {
  beforeEach(() => {
    h.generate.mockReset().mockResolvedValue({
      text: "轻便耐用，适合日常通勤与旅行。",
      scene: "PRODUCT_DESCRIPTION",
      action: "GENERATE",
      model: "deepseek-chat",
      usage: { total_tokens: 128 },
    });
    h.permissions = ["agent:writing:use"];
  });

  it("shows a suggestion for review and applies it only after confirmation", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByRole("button", { name: "AI 生成" }));

    expect(await screen.findByRole("region", { name: "AI 生成建议" })).toHaveTextContent(
      "轻便耐用，适合日常通勤与旅行。",
    );
    expect(h.generate).toHaveBeenCalledWith({
      scene: "PRODUCT_DESCRIPTION",
      action: "GENERATE",
      content: "",
      context: { title: "城市通勤双肩包", category: "箱包", brand: "Aura" },
      maxLength: 500,
      language: "zh-CN",
    });
    expect(screen.getByLabelText("商品描述")).toHaveValue("");

    await userEvent.click(screen.getByRole("button", { name: "采用建议" }));

    expect(screen.getByLabelText("商品描述")).toHaveValue("轻便耐用，适合日常通勤与旅行。");
    expect(screen.queryByRole("region", { name: "AI 生成建议" })).not.toBeInTheDocument();
  });

  it("uses polish mode when the field already contains text", async () => {
    render(<Harness initialValue="这个背包很好用。" />);

    await userEvent.click(screen.getByRole("button", { name: "AI 润色" }));

    await waitFor(() => expect(h.generate).toHaveBeenCalledWith(expect.objectContaining({
      action: "POLISH",
      content: "这个背包很好用。",
    })));
  });

  it("disables generation without the dedicated permission", () => {
    h.permissions = [];
    render(<Harness />);

    expect(screen.getByRole("button", { name: "AI 生成" })).toBeDisabled();
    expect(h.generate).not.toHaveBeenCalled();
  });

  it("shows a safe error message when generation fails", async () => {
    h.generate.mockRejectedValueOnce(new Error("provider-secret"));
    render(<Harness />);

    await userEvent.click(screen.getByRole("button", { name: "AI 生成" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("AI 生成失败，请稍后重试");
    expect(screen.queryByText(/provider-secret/)).not.toBeInTheDocument();
  });

  it("ignores a response that arrives after the field was edited", async () => {
    let resolveGeneration: ((value: { text: string }) => void) | undefined;
    h.generate.mockImplementationOnce(
      () => new Promise((resolve) => { resolveGeneration = resolve; }),
    );
    render(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: "AI 生成" }));
    await userEvent.type(screen.getByLabelText("商品描述"), "用户最新输入");

    await act(async () => {
      resolveGeneration?.({ text: "旧请求生成的建议" });
    });

    expect(screen.queryByRole("region", { name: "AI 生成建议" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("商品描述")).toHaveValue("用户最新输入");
  });

  it("discards a stale suggestion when the source context changes", async () => {
    const { rerender } = render(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: "AI 生成" }));
    expect(await screen.findByRole("region", { name: "AI 生成建议" })).toBeInTheDocument();

    rerender(<Harness title="商务登机箱" />);

    expect(screen.queryByRole("region", { name: "AI 生成建议" })).not.toBeInTheDocument();
  });
});
