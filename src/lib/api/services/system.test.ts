import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@/lib/api/client", () => ({
  default: { get: h.get, post: h.post, put: h.put, delete: h.delete },
}));

import { systemService } from "./system";

describe("self-service profile and system config", () => {
  beforeEach(() => {
    h.get.mockReset().mockResolvedValue({ code: 200, data: [] });
    h.post.mockReset().mockResolvedValue({ code: 200 });
    h.put.mockReset().mockResolvedValue({ code: 200 });
    h.delete.mockReset().mockResolvedValue({ code: 200 });
  });

  it("updates the current user through /users/me, not /users/{id}", () => {
    systemService.users.updateMe({
      realName: "张三",
      email: "zhangsan@example.com",
    });

    expect(h.put).toHaveBeenCalledWith("/system/api/system/users/me", {
      realName: "张三",
      email: "zhangsan@example.com",
    });
    expect(h.put.mock.calls[0][0]).not.toMatch(/users\/[0-9a-f-]+/);
  });

  it("uploads an avatar as multipart to /users/me/avatar", () => {
    const file = new File(["avatar"], "avatar.png", { type: "image/png" });

    systemService.users.uploadAvatar(file);

    const [url, body, config] = h.post.mock.calls[0];
    expect(url).toBe("/system/api/system/users/me/avatar");
    expect(body).toBeInstanceOf(FormData);
    expect((body as FormData).get("file")).toBe(file);
    expect(config).toMatchObject({
      headers: { "Content-Type": "multipart/form-data" },
    });
  });

  it("uses the lock request body and a separate unlock route", async () => {
    h.post.mockResolvedValueOnce({ code: 200 });
    await systemService.users.lock("u1", { reason: "risk", durationMinutes: 60 });
    expect(h.post).toHaveBeenCalledWith("/system/api/system/users/u1/lock", {
      reason: "risk",
      durationMinutes: 60,
    });

    await systemService.users.unlock("u1");
    expect(h.post.mock.calls[1][0]).toBe("/system/api/system/users/u1/unlock");
  });

  it("returns the structured password reset result", async () => {
    h.post.mockResolvedValueOnce({
      code: 200,
      data: { temporaryPassword: "temp", mustChangePassword: true, expiresAt: "2026-12-01 10:00:00" },
    });

    await expect(systemService.users.resetPassword("u1")).resolves.toEqual({
      temporaryPassword: "temp",
      mustChangePassword: true,
      expiresAt: "2026-12-01 10:00:00",
    });
  });

  it("posts batch operations and imports users as multipart", async () => {
    h.post.mockResolvedValueOnce({
      code: 200,
      data: { total: 1, succeeded: 1, failed: 0, results: [] },
    });
    await systemService.users.batch("disable", { ids: ["u1"], reason: "offboarding" });
    expect(h.post).toHaveBeenCalledWith(
      "/system/api/system/users/batch/disable",
      { ids: ["u1"], reason: "offboarding" },
    );

    const file = new File(["username\nu1"], "users.csv", { type: "text/csv" });
    h.post.mockResolvedValueOnce({
      code: 200,
      data: { total: 1, created: 1, failed: 0, errors: [] },
    });
    await systemService.users.importUsers(file, true);
    const [url, body, config] = h.post.mock.calls[1];
    expect(url).toBe("/system/api/system/users/import");
    expect(body).toBeInstanceOf(FormData);
    expect((body as FormData).get("file")).toBe(file);
    expect(config).toEqual({ params: { dryRun: true }, headers: { "Content-Type": undefined } });
  });

  it("reads login history and revokes a specific session", async () => {
    h.get.mockResolvedValueOnce({
      code: 200,
      data: { total: 0, pageNum: 1, pageSize: 20, pages: 0, records: [] },
    });
    await systemService.users.loginHistory("u1", { page: 1, size: 20, operationType: "LOGIN" });
    expect(h.get).toHaveBeenCalledWith("/system/api/system/users/u1/login-history", {
      params: { page: 1, size: 20, operationType: "LOGIN" },
    });

    h.delete.mockResolvedValueOnce({ code: 200, data: 1 });
    await expect(
      systemService.users.revokeSession("u1", "session-1", "lost device"),
    ).resolves.toBe(1);
    expect(h.delete).toHaveBeenCalledWith(
      "/system/api/system/users/u1/sessions/session-1",
      { params: { reason: "lost device" } },
    );
  });

  it("reads the config list", () => {
    systemService.config.list();

    expect(h.get.mock.calls[0][0]).toBe("/system/api/system/config");
  });

  it("upserts a tenant override through PUT", () => {
    systemService.config.upsert({
      configKey: "ui.theme",
      configValue: "dark",
      valueType: "STRING",
      scope: "TENANT",
    });

    expect(h.put).toHaveBeenCalledWith("/system/api/system/config", {
      configKey: "ui.theme",
      configValue: "dark",
      valueType: "STRING",
      scope: "TENANT",
    });
  });
});
