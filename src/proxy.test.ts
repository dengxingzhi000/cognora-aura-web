import { NextRequest, NextResponse } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl/middleware", () => ({
  default: () => () => new NextResponse(null, { status: 200 }),
}));

vi.mock("./i18n/routing", () => ({
  routing: {
    defaultLocale: "zh-CN",
    locales: ["zh-CN", "en-US"],
    localePrefix: "always",
  },
}));

import { proxy } from "./proxy";

const originalTenantId = process.env.COGNORA_DEFAULT_TENANT_ID;
const originalTenantCode = process.env.COGNORA_DEFAULT_TENANT_CODE;

afterEach(() => {
  if (originalTenantId === undefined) delete process.env.COGNORA_DEFAULT_TENANT_ID;
  else process.env.COGNORA_DEFAULT_TENANT_ID = originalTenantId;
  if (originalTenantCode === undefined) delete process.env.COGNORA_DEFAULT_TENANT_CODE;
  else process.env.COGNORA_DEFAULT_TENANT_CODE = originalTenantCode;
});

describe("proxy API tenant fallback", () => {
  it("adds configured tenant headers when a stale client omits them", () => {
    process.env.COGNORA_DEFAULT_TENANT_ID = "019a0aee-0000-7000-8000-000000000002";
    process.env.COGNORA_DEFAULT_TENANT_CODE = "default";
    const request = new NextRequest("http://localhost/auth/api/auth/login", {
      headers: { origin: "http://localhost" },
    });

    const response = proxy(request) as NextResponse;

    expect(response.headers.get("x-middleware-request-x-tenant-id")).toBe(
      "019a0aee-0000-7000-8000-000000000002",
    );
    expect(response.headers.get("x-middleware-request-x-tenant-code")).toBe("default");
  });

  it("does not override an explicit tenant selection", () => {
    process.env.COGNORA_DEFAULT_TENANT_ID = "019a0aee-0000-7000-8000-000000000002";
    const request = new NextRequest("http://localhost/auth/api/auth/login", {
      headers: { "x-tenant-id": "tenant-explicit", "x-tenant-code": "custom" },
    });

    const response = proxy(request) as NextResponse;

    expect(response.headers.get("x-middleware-request-x-tenant-id")).toBe("tenant-explicit");
    expect(response.headers.get("x-middleware-request-x-tenant-code")).toBe("custom");
  });
});
