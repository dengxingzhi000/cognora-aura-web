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

import { liveApi } from "./ecommerce";

/**
 * ecom-live 把「置顶讲解」和「评价审核」的参数放在查询串上（POST 无请求体），
 * 其余写接口收 JSON。写错位置就是运行期 400，所以这里把这条分界钉住。
 */
describe("live api service", () => {
  beforeEach(() => {
    h.get.mockReset().mockResolvedValue({ code: 200, data: { records: [], total: 0 } });
    h.post.mockReset().mockResolvedValue({ code: 200, data: {} });
    h.put.mockReset().mockResolvedValue({ code: 200, data: {} });
    h.delete.mockReset().mockResolvedValue({ code: 200, data: true });
  });

  it("sends the room filters as query params", () => {
    liveApi.rooms.page({ page: 2, size: 10, status: "LIVE", keyword: "新品" });

    expect(h.get).toHaveBeenCalledWith("/ecom-live/api/v1/live/rooms/page", {
      params: { page: 2, size: 10, status: "LIVE", keyword: "新品" },
    });
  });

  it("pins a live product through the query string", () => {
    liveApi.products.pin("9", false);

    expect(h.post).toHaveBeenCalledWith(
      "/ecom-live/api/v1/live/live-products/9/pin",
      null,
      { params: { pinned: false } }
    );
  });

  it("moderates a review with status and reason on the query string", () => {
    liveApi.reviews.moderate("12", "REJECTED", "含有广告");

    expect(h.post).toHaveBeenCalledWith(
      "/ecom-live/api/v1/live/reviews/12/moderate",
      null,
      { params: { status: "REJECTED", reason: "含有广告" } }
    );
  });

  it("starts a room without a request body", () => {
    liveApi.rooms.start("5");

    expect(h.post).toHaveBeenCalledWith(
      "/ecom-live/api/v1/live/rooms/5/start",
      undefined
    );
  });

  it("creates a tip with the gift id kept as a string", () => {
    liveApi.tips.create("930000000000000301", {
      giftId: "930000000000000300",
      quantity: 2,
      paymentChannel: "ALIPAY",
      idempotencyKey: "k-1",
    });

    expect(h.post).toHaveBeenCalledWith(
      "/ecom-live/api/v1/live/rooms/930000000000000301/tips",
      {
        giftId: "930000000000000300",
        quantity: 2,
        paymentChannel: "ALIPAY",
        idempotencyKey: "k-1",
      }
    );
  });

  it("deletes a gift by id", () => {
    liveApi.gifts.remove("7");

    expect(h.delete).toHaveBeenCalledWith("/ecom-live/api/v1/live/gifts/7", {
      params: undefined,
    });
  });
});
