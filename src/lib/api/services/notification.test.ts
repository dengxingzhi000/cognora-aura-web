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

import { notificationApiService } from "./notification";

describe("notification preference API", () => {
  beforeEach(() => {
    h.get.mockReset().mockResolvedValue({ code: 200, data: [] });
    h.post.mockReset().mockResolvedValue({ code: 200, data: {} });
    h.put.mockReset().mockResolvedValue({ code: 200, data: {} });
    h.delete.mockReset().mockResolvedValue({ code: 200, data: true });
  });

  it("lists the current user's preferences", () => {
    notificationApiService.preferences.listByUser("u-1");

    expect(h.get).toHaveBeenCalledWith(
      "/scm-notify/sys-user-notification-preference/user/u-1",
      { params: undefined }
    );
  });

  it("creates a preference with a quiet-hours window", () => {
    notificationApiService.preferences.create({
      userId: "u-1",
      notificationType: "SYSTEM",
      channel: "EMAIL",
      enabled: true,
      quietHoursStart: "22:00",
      quietHoursEnd: "08:00",
    });

    expect(h.post).toHaveBeenCalledWith(
      "/scm-notify/sys-user-notification-preference",
      {
        userId: "u-1",
        notificationType: "SYSTEM",
        channel: "EMAIL",
        enabled: true,
        quietHoursStart: "22:00",
        quietHoursEnd: "08:00",
      }
    );
  });

  it("updates and resets a preference", () => {
    notificationApiService.preferences.update({
      id: "p-1",
      enabled: false,
      quietHoursStart: null,
      quietHoursEnd: null,
    });

    expect(h.put).toHaveBeenCalledWith(
      "/scm-notify/sys-user-notification-preference",
      {
        id: "p-1",
        enabled: false,
        quietHoursStart: null,
        quietHoursEnd: null,
      }
    );

    notificationApiService.preferences.remove("p-1");
    expect(h.delete).toHaveBeenCalledWith(
      "/scm-notify/sys-user-notification-preference/p-1",
      { params: undefined }
    );
  });
});