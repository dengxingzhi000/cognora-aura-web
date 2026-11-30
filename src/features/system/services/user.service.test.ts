import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  importTemplate: vi.fn(),
  exportUsers: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/lib/api/services/system", () => ({
  systemService: {
    users: {
      importTemplate: h.importTemplate,
      exportUsers: h.exportUsers,
      create: h.create,
      update: h.update,
    },
  },
}));

import { userService } from "./user.service";

describe("user CSV services", () => {
  beforeEach(() => {
    h.importTemplate.mockReset();
    h.exportUsers.mockReset();
    h.create.mockReset().mockResolvedValue(undefined);
    h.update.mockReset().mockResolvedValue(undefined);
  });

  it("omits server-managed fields when creating users", async () => {
    await userService.create({
      username: "newuser",
      displayName: "新用户",
      password: "Password123",
      status: "disabled",
      roleIds: ["role-1"],
    });

    const payload = h.create.mock.calls[0][0];
    expect(payload.username).toBe("newuser");
    expect(payload.roleIds).toEqual(["role-1"]);
    expect(payload).not.toHaveProperty("id");
    expect(payload).not.toHaveProperty("status");
  });

  it("sends only editable fields and the optimistic version on update", async () => {
    await userService.update("u1", {
      username: "ignored",
      displayName: "新姓名",
      password: "ignored",
      status: "locked",
      roleIds: ["ignored"],
      version: 9,
    });

    const payload = h.update.mock.calls[0][1];
    expect(payload.realName).toBe("新姓名");
    expect(payload.version).toBe(9);
    expect(payload).not.toHaveProperty("username");
    expect(payload).not.toHaveProperty("password");
    expect(payload).not.toHaveProperty("status");
    expect(payload).not.toHaveProperty("roleIds");
  });

  it("returns the interceptor Blob directly for the import template", async () => {
    const blob = new Blob(["username"], { type: "text/csv" });
    h.importTemplate.mockResolvedValue(blob);

    await expect(userService.importTemplate()).resolves.toBe(blob);
  });

  it("returns the interceptor Blob directly for user export", async () => {
    const blob = new Blob(["username\nu1"], { type: "text/csv" });
    h.exportUsers.mockResolvedValue(blob);

    await expect(
      userService.exportUsers({ params: { current: 2, keyword: "admin" }, includeSensitive: false }),
    ).resolves.toBe(blob);
    expect(h.exportUsers).toHaveBeenCalledWith(
      { page: 2, size: 20, username: "admin", status: undefined },
      false,
    );
  });
});
