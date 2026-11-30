import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock("@/lib/api/client", () => ({
  default: { get: h.get, post: h.post },
}));

import { authService } from "./auth";

describe("auth session service", () => {
  beforeEach(() => {
    h.get.mockReset().mockResolvedValue({ code: 200, data: [] });
    h.post
      .mockReset()
      .mockResolvedValue({ code: 200, data: { revokedCount: 2 } });
  });

  it("reads the self-service session list from the auth gateway prefix", () => {
    authService.sessions.list();

    expect(h.get).toHaveBeenCalledWith("/auth/api/auth/sessions");
  });

  it("revokes other sessions without sending a session id", () => {
    authService.sessions.logoutOthers();

    expect(h.post).toHaveBeenCalledWith(
      "/auth/api/auth/sessions/logout-others"
    );
    expect(h.post.mock.calls[0]).toHaveLength(1);
  });

  it("initializes and enables TOTP through the self-service 2FA routes", async () => {
    h.post.mockResolvedValueOnce({
      code: 200,
      data: { secret: "secret", otpauthUri: "otpauth://totp/test" },
    });

    await expect(authService.twoFactor.setup()).resolves.toEqual({
      secret: "secret",
      otpauthUri: "otpauth://totp/test",
    });
    expect(h.post).toHaveBeenCalledWith("/auth/api/auth/2fa/setup");

    await authService.twoFactor.enable({ code: "123456" });
    expect(h.post).toHaveBeenCalledWith("/auth/api/auth/2fa/enable", { code: "123456" });
  });

  it("regenerates recovery codes only after TOTP verification", async () => {
    h.post.mockResolvedValueOnce({ code: 200, data: { codes: ["recovery-1"] } });

    await expect(
      authService.twoFactor.regenerateRecoveryCodes({ code: "654321" }),
    ).resolves.toEqual({ codes: ["recovery-1"] });
    expect(h.post).toHaveBeenCalledWith(
      "/auth/api/auth/2fa/recovery-codes/regenerate",
      { code: "654321" },
    );
  });

  it("returns the revoked count from the envelope", async () => {
    await expect(authService.sessions.logoutOthers()).resolves.toEqual({
      revokedCount: 2,
    });
  });
});
