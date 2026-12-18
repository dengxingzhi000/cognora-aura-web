import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AuthShell } from "./auth-shell";

vi.mock("next-intl", () => ({
  // 模拟 next-intl 的命名空间行为:useTranslations("login") 返回的 t 会把命名空间拼进 key
  useTranslations: (ns: string) => (key: string) => `${ns}.${key}`,
}));

describe("AuthShell", () => {
  it("renders the monochrome brand mark, the form and the legal copy", () => {
    render(
      <AuthShell>
        <p>content</p>
      </AuthShell>
    );

    expect(screen.getByText("login.brandName")).toBeInTheDocument();
    expect(screen.getByText("content")).toBeInTheDocument();
    expect(screen.getByText("login.legal")).toBeInTheDocument();
  });

  it("scopes the shadcn variables to the themed auth palette", () => {
    const { container } = render(<AuthShell>content</AuthShell>);
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue("--background")).toBe("var(--auth-bg)");
    expect(root.style.getPropertyValue("--foreground")).toBe("var(--auth-ink)");
    expect(root.style.getPropertyValue("--primary")).toBe("var(--auth-btn)");
    expect(root.style.getPropertyValue("--ring")).toBe("var(--auth-focus)");
  });

  it("uses a single centered column with no cover illustration", () => {
    render(
      <AuthShell>
        <p>content</p>
      </AuthShell>
    );

    expect(screen.getByText("content")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "login.heroAlt" })).toBeNull();
    expect(screen.getAllByRole("main")).toHaveLength(1);
  });
});
