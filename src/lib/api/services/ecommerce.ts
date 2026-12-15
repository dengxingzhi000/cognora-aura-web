import apiClient from "../client";
import { unwrap } from "../envelope";
import type { MpPage } from "../contracts/page";
import type {
  AddToCartPayload,
  CartItem,
  Coupon,
  CouponIssuePayload,
  CouponUsePayload,
  CouponVerifyPayload,
  CreateFulfillmentPayload,
  CreateGroupBuyPayload,
  CreatePaymentPayload,
  CreateRefundPayload,
  EcomMember,
  FlashSale,
  FulfillmentOrder,
  GroupBuy,
  GroupBuyMember,
  MemberAddress,
  MemberAddressPayload,
  MemberPointsLog,
  MemberProfilePayload,
  MemberRegisterPayload,
  OcOrder,
  OcOrderItem,
  PaymentOrderDTO,
  PaymentRefundDTO,
  PointsPayload,
  ProductDocument,
  Review,
  ReviewPayload,
  Seller,
  Tracking,
} from "../contracts/ecommerce";
import type {
  AbTest,
  AbTestAssignment,
  Bundle,
  BundleItem,
  BrowsingHistory,
  ChannelConfig,
  CouponTemplate,
  DropshipConfig,
  DropshipOrder,
  Favorite,
  OcOrderEvent,
  OcOrderLogistics,
  OcOrderPaymentRecord,
  OcOrderSplit,
  OcOrderStateHistory,
  ProductDisplay,
  RecommendationLog,
  Reconciliation,
  ReviewReply,
  RoutingRule,
  SellerShop,
  ThreePlConfig,
  ThreePlOrder,
  TieredPricing,
  CreateLiveTipPayload,
  LiveGift,
  LiveMessage,
  LiveProductLink,
  LiveReview,
  LiveRoom,
  LiveRoomDetail,
  LiveTip,
  LiveTipRankItem,
} from "../contracts/ecommerce";

/**
 * Every e-commerce service is reached through the gateway's Nacos discovery
 * locator (`/scm-<service>/**` with the first segment stripped), exactly like
 * the older business services.
 */
const MEMBER_BASE = "/scm-member/api/v1";
const MALL_BASE = "/scm-mall/api/v1/mall";
const PROMOTION_BASE = "/scm-promotion/api/v1/promotions";
const PAYMENT_BASE = "/scm-payment/api/v1/payments";
const ORDER_CENTER_BASE = "/scm-order-center/api/v1/orders";
const FULFILLMENT_BASE = "/scm-fulfillment/api/v1/fulfillments";
const SEARCH_BASE = "/scm-search/api/v1/search";

/**
 * 直播域由 ecom-live 提供，网关按服务名原样暴露（`/ecom-live/**`），
 * 不经过 `scm-*` 兼容别名——那个开关默认关闭。
 */
const LIVE_BASE = "/ecom-live/api/v1/live";

const get = <T>(url: string, params?: object) =>
  unwrap<T>(apiClient.get(url, { params }));

const post = <T>(url: string, data?: unknown) =>
  unwrap<T>(apiClient.post(url, data));

const put = <T>(url: string, data?: unknown, params?: object) =>
  unwrap<T>(apiClient.put(url, data, { params }));

const del = <T>(url: string, params?: object) =>
  unwrap<T>(apiClient.delete(url, { params }));
/** POST 但参数在查询串上（如置顶讲解、评价审核），请求体为空。 */
const postQuery = <T>(url: string, params?: object) =>
  unwrap<T>(apiClient.post(url, null, { params }));

export interface MemberQuery {
  page?: number;
  size?: number;
  keyword?: string;
  memberLevel?: number;
  status?: number;
}

export interface PaymentQuery {
  page?: number;
  size?: number;
  orderNo?: string;
  userId?: string;
  paymentChannel?: string;
  status?: number;
}

export interface RefundQuery {
  page?: number;
  size?: number;
  paymentNo?: string;
  orderNo?: string;
  userId?: string;
  status?: number;
}

export interface OrderQuery {
  page?: number;
  size?: number;
  orderNo?: string;
  userId?: string;
  status?: number;
}

export interface FulfillmentQuery {
  page?: number;
  size?: number;
  orderNo?: string;
  userId?: string;
  status?: number;
}

export interface CouponQuery {
  page?: number;
  size?: number;
  userId?: string;
  status?: number;
}

export const memberApi = {
  page: (query: MemberQuery) =>
    get<MpPage<EcomMember>>(`${MEMBER_BASE}/members/page`, query),
  register: (payload: MemberRegisterPayload) =>
    post<EcomMember>(`${MEMBER_BASE}/members/register`, payload),
  get: (userId: string) =>
    get<EcomMember>(`${MEMBER_BASE}/members/${encodeURIComponent(userId)}`),
  update: (userId: string, payload: MemberProfilePayload) =>
    put<EcomMember>(
      `${MEMBER_BASE}/members/${encodeURIComponent(userId)}`,
      payload
    ),
  updateLevel: (userId: string, level: number) =>
    put<boolean>(
      `${MEMBER_BASE}/members/${encodeURIComponent(userId)}/level`,
      null,
      { level }
    ),

  addresses: {
    list: (userId: string) =>
      get<MemberAddress[]>(
        `${MEMBER_BASE}/members/${encodeURIComponent(userId)}/addresses`
      ),
    create: (userId: string, payload: MemberAddressPayload) =>
      post<MemberAddress>(
        `${MEMBER_BASE}/members/${encodeURIComponent(userId)}/addresses`,
        payload
      ),
    update: (userId: string, addressId: number, payload: MemberAddressPayload) =>
      put<boolean>(
        `${MEMBER_BASE}/members/${encodeURIComponent(userId)}/addresses/${addressId}`,
        payload
      ),
    remove: (userId: string, addressId: number) =>
      del<boolean>(
        `${MEMBER_BASE}/members/${encodeURIComponent(userId)}/addresses/${addressId}`
      ),
    setDefault: (userId: string, addressId: number) =>
      put<boolean>(
        `${MEMBER_BASE}/members/${encodeURIComponent(userId)}/addresses/${addressId}/default`
      ),
  },

  points: {
    balance: (userId: string) =>
      get<number>(
        `${MEMBER_BASE}/members/${encodeURIComponent(userId)}/points`
      ),
    log: (userId: string) =>
      get<MemberPointsLog[]>(
        `${MEMBER_BASE}/members/${encodeURIComponent(userId)}/points/log`
      ),
    add: (userId: string, payload: PointsPayload) =>
      post<boolean>(
        `${MEMBER_BASE}/members/${encodeURIComponent(userId)}/points/add`,
        payload
      ),
    deduct: (userId: string, payload: PointsPayload) =>
      post<boolean>(
        `${MEMBER_BASE}/members/${encodeURIComponent(userId)}/points/deduct`,
        payload
      ),
  },
};

export const mallApi = {
  cart: {
    get: (userId: string) =>
      get<CartItem[]>(`${MALL_BASE}/cart`, { userId }),
    add: (payload: AddToCartPayload) =>
      post<boolean>(`${MALL_BASE}/cart`, payload),
    updateQuantity: (cartItemId: number, userId: string, quantity: number) =>
      put<boolean>(`${MALL_BASE}/cart/${cartItemId}`, { userId, quantity }),
    remove: (cartItemId: number, userId: string) =>
      del<boolean>(`${MALL_BASE}/cart/${cartItemId}`, { userId }),
    clear: (userId: string) =>
      del<boolean>(`${MALL_BASE}/cart/clear`, { userId }),
  },

  reviews: {
    create: (payload: ReviewPayload) =>
      post<Review>(`${MALL_BASE}/reviews`, payload),
    listByProduct: (productId: number, page = 1, size = 20) =>
      get<MpPage<Review>>(`${MALL_BASE}/products/${productId}/reviews`, {
        page,
        size,
      }),
    remove: (reviewId: number, userId: string) =>
      del<boolean>(`${MALL_BASE}/reviews/${reviewId}`, { userId }),
  },

  sellers: {
    register: (payload: Partial<Seller>) =>
      post<Seller>(`${MALL_BASE}/sellers`, payload),
    page: (params: {
      page?: number;
      size?: number;
      keyword?: string;
      status?: number;
    }) => get<MpPage<Seller>>(`${MALL_BASE}/sellers/page`, params),
    get: (sellerId: number) => get<Seller>(`${MALL_BASE}/sellers/${sellerId}`),
  },
};

export const promotionApi = {
  coupons: {
    page: (query: CouponQuery) =>
      get<MpPage<Coupon>>(`${PROMOTION_BASE}/coupons/page`, query),
    issue: (payload: CouponIssuePayload) =>
      post<Coupon>(`${PROMOTION_BASE}/coupons/issue`, payload),
    verify: (payload: CouponVerifyPayload) =>
      post<Coupon>(`${PROMOTION_BASE}/coupons/verify`, payload),
    use: (payload: CouponUsePayload) =>
      post<boolean>(`${PROMOTION_BASE}/coupons/use`, payload),
    listByUser: (userId: string) =>
      get<Coupon[]>(
        `${PROMOTION_BASE}/coupons/user/${encodeURIComponent(userId)}`
      ),
  },

  flashSales: {
    active: () => get<FlashSale[]>(`${PROMOTION_BASE}/flash-sales/active`),
    checkStock: (flashSaleId: number, skuId: number) =>
      post<boolean>(`${PROMOTION_BASE}/flash-sales/check-stock`, {
        flashSaleId,
        skuId,
      }),
    purchase: (flashSaleId: number, skuId: number, quantity: number) =>
      post<boolean>(`${PROMOTION_BASE}/flash-sales/purchase`, {
        flashSaleId,
        skuId,
        quantity,
      }),
  },

  groups: {
    create: (payload: CreateGroupBuyPayload) =>
      post<GroupBuy>(`${PROMOTION_BASE}/groups`, payload),
    join: (groupBuyId: number, userId: number) =>
      post<GroupBuy>(`${PROMOTION_BASE}/groups/${groupBuyId}/join`, {
        userId,
      }),
    get: (groupBuyId: number) =>
      get<GroupBuy>(`${PROMOTION_BASE}/groups/${groupBuyId}`),
    members: (groupBuyId: number) =>
      get<GroupBuyMember[]>(`${PROMOTION_BASE}/groups/${groupBuyId}/members`),
  },
};

export const paymentApi = {
  page: (query: PaymentQuery) =>
    get<MpPage<PaymentOrderDTO>>(`${PAYMENT_BASE}/page`, query),
  create: (payload: CreatePaymentPayload) =>
    post<PaymentOrderDTO>(`${PAYMENT_BASE}/create`, payload),
  get: (paymentNo: string) =>
    get<PaymentOrderDTO>(`${PAYMENT_BASE}/${encodeURIComponent(paymentNo)}`),
  cancel: (paymentNo: string) =>
    post<boolean>(`${PAYMENT_BASE}/${encodeURIComponent(paymentNo)}/cancel`),

  refunds: {
    page: (query: RefundQuery) =>
      get<MpPage<PaymentRefundDTO>>(`${PAYMENT_BASE}/refunds/page`, query),
    create: (payload: CreateRefundPayload) =>
      post<PaymentRefundDTO>(`${PAYMENT_BASE}/refunds`, payload),
    get: (refundNo: string) =>
      get<PaymentRefundDTO>(
        `${PAYMENT_BASE}/refunds/${encodeURIComponent(refundNo)}`
      ),
    approve: (refundNo: string) =>
      post<PaymentRefundDTO>(
        `${PAYMENT_BASE}/refunds/${encodeURIComponent(refundNo)}/approve`
      ),
    reject: (refundNo: string, reason?: string) =>
      post<PaymentRefundDTO>(
        `${PAYMENT_BASE}/refunds/${encodeURIComponent(refundNo)}/reject`,
        { reason }
      ),
  },
};

export const orderCenterApi = {
  page: (query: OrderQuery) =>
    get<MpPage<OcOrder>>(`${ORDER_CENTER_BASE}/page`, query),
  create: (order: Omit<OcOrder, "id">, items: OcOrderItem[]) =>
    post<OcOrder>(ORDER_CENTER_BASE, { order, items }),
  get: (orderNo: string) =>
    get<OcOrder>(`${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}`),
  items: (orderNo: string) =>
    get<OcOrderItem[]>(
      `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/items`
    ),
  cancel: (orderNo: string, reason?: string) =>
    post<boolean>(`${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/cancel`, {
      reason,
    }),
  pay: (orderNo: string, paymentNo: string) =>
    post<boolean>(`${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/pay`, {
      paymentNo,
    }),
  ship: (orderNo: string, logisticsNo: string) =>
    post<boolean>(`${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/ship`, {
      logisticsNo,
    }),
  deliver: (orderNo: string) =>
    post<boolean>(
      `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/deliver`
    ),
  confirm: (orderNo: string) =>
    post<boolean>(
      `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/confirm`
    ),
};

export const fulfillmentApi = {
  page: (query: FulfillmentQuery) =>
    get<MpPage<FulfillmentOrder>>(`${FULFILLMENT_BASE}/page`, query),
  create: (payload: CreateFulfillmentPayload) =>
    post<FulfillmentOrder>(FULFILLMENT_BASE, payload),
  get: (fulfillmentNo: string) =>
    get<FulfillmentOrder>(
      `${FULFILLMENT_BASE}/${encodeURIComponent(fulfillmentNo)}`
    ),
  cancel: (fulfillmentNo: string, reason?: string) =>
    post<boolean>(
      `${FULFILLMENT_BASE}/${encodeURIComponent(fulfillmentNo)}/cancel`,
      { reason }
    ),
  pick: (fulfillmentNo: string) =>
    post<boolean>(
      `${FULFILLMENT_BASE}/${encodeURIComponent(fulfillmentNo)}/pick`
    ),
  pack: (fulfillmentNo: string) =>
    post<boolean>(
      `${FULFILLMENT_BASE}/${encodeURIComponent(fulfillmentNo)}/pack`
    ),
  ship: (fulfillmentNo: string, trackingNo: string, carrier: string) =>
    post<boolean>(
      `${FULFILLMENT_BASE}/${encodeURIComponent(fulfillmentNo)}/ship`,
      { trackingNo, carrier }
    ),
  deliver: (fulfillmentNo: string) =>
    post<boolean>(
      `${FULFILLMENT_BASE}/${encodeURIComponent(fulfillmentNo)}/deliver`
    ),

  tracking: {
    record: (payload: Tracking) =>
      post<Tracking>(`${FULFILLMENT_BASE}/tracking`, payload),
    byTrackingNo: (trackingNo: string) =>
      get<Tracking[]>(
        `${FULFILLMENT_BASE}/tracking/${encodeURIComponent(trackingNo)}`
      ),
    byFulfillmentNo: (fulfillmentNo: string) =>
      get<Tracking[]>(
        `${FULFILLMENT_BASE}/${encodeURIComponent(fulfillmentNo)}/tracking`
      ),
    latest: (fulfillmentNo: string) =>
      get<Tracking>(
        `${FULFILLMENT_BASE}/${encodeURIComponent(fulfillmentNo)}/tracking/latest`
      ),
  },
};

export const searchApi = {
  products: (params: {
    keyword?: string;
    categoryId?: number;
    brandId?: number;
    page?: number;
    size?: number;
  }) => get<ProductDocument[]>(`${SEARCH_BASE}/products`, params),
  similar: (productId: number, limit = 10) =>
    get<ProductDocument[]>(`${SEARCH_BASE}/products/${productId}/similar`, {
      limit,
    }),
  personalized: (userId: number, limit = 20) =>
    get<ProductDocument[]>(
      `${SEARCH_BASE}/products/personalized/${userId}`,
      { limit }
    ),
  indexProduct: (document: ProductDocument) =>
    post<boolean>(`${SEARCH_BASE}/index/product`, document),
  removeProduct: (productId: number) =>
    del<boolean>(`${SEARCH_BASE}/index/product/${productId}`),
  bulkIndex: (documents: ProductDocument[]) =>
    post<number>(`${SEARCH_BASE}/index/products`, documents),
  reindexAll: () => post<number>(`${SEARCH_BASE}/index/reindex`),
  deleteIndexedProduct: (productId: number) =>
    del<boolean>(`${SEARCH_BASE}/index/products/${productId}`),
};

/* ------------------------------------------------------------------ */
/* 2026-12 补齐：此前已建表但无接口的资源                               */
/* ------------------------------------------------------------------ */

const PAYMENT_CHANNEL_BASE = "/scm-payment/api/v1/payment-channels";
const PAYMENT_RECON_BASE = "/scm-payment/api/v1/payment-reconciliations";

export const mallCatalogApi = {
  shops: {
    page: (params: {
      page?: number;
      size?: number;
      sellerId?: number;
      status?: number;
      keyword?: string;
    }) => get<MpPage<SellerShop>>(`${MALL_BASE}/shops/page`, params),
    listBySeller: (sellerId: number) =>
      get<SellerShop[]>(`${MALL_BASE}/shops/seller/${sellerId}`),
    detail: (id: number) => get<SellerShop>(`${MALL_BASE}/shops/detail/${id}`),
    create: (payload: Partial<SellerShop>) =>
      post<SellerShop>(`${MALL_BASE}/shops`, payload),
    update: (id: number, payload: Partial<SellerShop>) =>
      put<SellerShop>(`${MALL_BASE}/shops/${id}`, payload),
    remove: (id: number) => del<boolean>(`${MALL_BASE}/shops/${id}`),
  },

  display: {
    page: (params: {
      page?: number;
      size?: number;
      sellerId?: number;
      status?: number;
      keyword?: string;
    }) =>
      get<MpPage<ProductDisplay>>(`${MALL_BASE}/product-display/page`, params),
    byProduct: (productId: number) =>
      get<ProductDisplay>(`${MALL_BASE}/product-display/product/${productId}`),
    upsert: (payload: Partial<ProductDisplay>) =>
      post<ProductDisplay>(`${MALL_BASE}/product-display`, payload),
    remove: (id: number) => del<boolean>(`${MALL_BASE}/product-display/${id}`),
    refreshStats: (
      productId: number,
      params: { rating?: number; reviewDelta?: number; salesDelta?: number }
    ) => {
      const query = new URLSearchParams();
      if (params.rating !== undefined) query.set("rating", String(params.rating));
      if (params.reviewDelta !== undefined)
        query.set("reviewDelta", String(params.reviewDelta));
      if (params.salesDelta !== undefined)
        query.set("salesDelta", String(params.salesDelta));
      const suffix = query.toString() ? `?${query.toString()}` : "";
      return post<boolean>(
        `${MALL_BASE}/product-display/stats/${productId}${suffix}`
      );
    },
  },

  reviewReplies: {
    list: (reviewId: number) =>
      get<ReviewReply[]>(`${MALL_BASE}/reviews/${reviewId}/replies`),
    create: (reviewId: number, payload: { sellerId?: number; content: string }) =>
      post<ReviewReply>(`${MALL_BASE}/reviews/${reviewId}/replies`, payload),
    remove: (reviewId: number, replyId: number) =>
      del<boolean>(`${MALL_BASE}/reviews/${reviewId}/replies/${replyId}`),
  },

  favorites: {
    page: (params: { userId?: string; page?: number; size?: number }) =>
      get<MpPage<Favorite>>(`${MALL_BASE}/favorites/page`, params),
    toggle: (productId: number) =>
      post<{ productId: number; favorited: boolean }>(
        `${MALL_BASE}/favorites/toggle/${productId}`
      ),
    remove: (productId: number) =>
      del<boolean>(`${MALL_BASE}/favorites/${productId}`),
  },

  history: {
    page: (params: { userId?: string; page?: number; size?: number }) =>
      get<MpPage<BrowsingHistory>>(`${MALL_BASE}/history/page`, params),
    record: (payload: { productId: number; categoryId?: number }) =>
      post<BrowsingHistory>(`${MALL_BASE}/history`, payload),
    clear: () => del<boolean>(`${MALL_BASE}/history`),
  },

  /**
   * 后台跨用户核对：自助端点强制「仅本人」，管理端走独立命名空间。
   */
  memberActivity: {
    favoritesPage: (params: {
      userId?: string;
      page?: number;
      size?: number;
    }) => get<MpPage<Favorite>>(`${MALL_BASE}/member-activity/favorites/page`, params),
    historyPage: (params: {
      userId?: string;
      page?: number;
      size?: number;
    }) =>
      get<MpPage<BrowsingHistory>>(
        `${MALL_BASE}/member-activity/history/page`,
        params
      ),
  },
};

export const promotionAdvancedApi = {
  bundles: {
    page: (params: {
      page?: number;
      size?: number;
      status?: number;
      keyword?: string;
    }) => get<MpPage<Bundle>>(`${PROMOTION_BASE}/bundles/page`, params),
    items: (id: number) =>
      get<BundleItem[]>(`${PROMOTION_BASE}/bundles/${id}/items`),
    create: (payload: { bundle: Partial<Bundle>; items: Partial<BundleItem>[] }) =>
      post<Bundle>(`${PROMOTION_BASE}/bundles`, payload),
    update: (id: number, payload: Partial<Bundle>) =>
      put<Bundle>(`${PROMOTION_BASE}/bundles/${id}`, payload),
    replaceItems: (id: number, items: Partial<BundleItem>[]) =>
      put<BundleItem[]>(`${PROMOTION_BASE}/bundles/${id}/items`, items),
    remove: (id: number) => del<boolean>(`${PROMOTION_BASE}/bundles/${id}`),
  },

  tieredPricing: {
    page: (params: {
      page?: number;
      size?: number;
      activityId?: number;
      productId?: number;
    }) =>
      get<MpPage<TieredPricing>>(`${PROMOTION_BASE}/tiered-pricing/page`, params),
    byProduct: (productId: number) =>
      get<TieredPricing[]>(`${PROMOTION_BASE}/tiered-pricing/product/${productId}`),
    quote: (params: { productId: number; quantity: number; fallbackPrice?: number }) =>
      get<Record<string, unknown>>(`${PROMOTION_BASE}/tiered-pricing/quote`, params),
    create: (payload: Partial<TieredPricing>) =>
      post<TieredPricing>(`${PROMOTION_BASE}/tiered-pricing`, payload),
    update: (id: number, payload: Partial<TieredPricing>) =>
      put<TieredPricing>(`${PROMOTION_BASE}/tiered-pricing/${id}`, payload),
    remove: (id: number) =>
      del<boolean>(`${PROMOTION_BASE}/tiered-pricing/${id}`),
  },

  abTests: {
    page: (params: {
      page?: number;
      size?: number;
      status?: number;
      keyword?: string;
    }) => get<MpPage<AbTest>>(`${PROMOTION_BASE}/ab-tests/page`, params),
    create: (payload: Partial<AbTest>) =>
      post<AbTest>(`${PROMOTION_BASE}/ab-tests`, payload),
    update: (id: number, payload: Partial<AbTest>) =>
      put<AbTest>(`${PROMOTION_BASE}/ab-tests/${id}`, payload),
    updateStatus: (id: number, status: number) =>
      put<AbTest>(`${PROMOTION_BASE}/ab-tests/${id}/status`, null, { status }),
    assign: (id: number) =>
      post<AbTestAssignment>(`${PROMOTION_BASE}/ab-tests/${id}/assign`),
    assignment: (id: number, userId: string) =>
      get<AbTestAssignment>(
        `${PROMOTION_BASE}/ab-tests/${id}/assignments/${encodeURIComponent(userId)}`
      ),
  },

  recommendations: {
    page: (params: {
      page?: number;
      size?: number;
      userId?: string;
      productId?: number;
      clicked?: boolean;
    }) =>
      get<MpPage<RecommendationLog>>(`${PROMOTION_BASE}/recommendations/page`, params),
    log: (payload: {
      productId: number;
      recommendationType?: string;
      score?: number;
      position?: number;
    }) => post<RecommendationLog>(`${PROMOTION_BASE}/recommendations`, payload),
    markClicked: (logId: number) =>
      post<boolean>(`${PROMOTION_BASE}/recommendations/${logId}/click`),
    top: (limit = 10) =>
      get<number[]>(`${PROMOTION_BASE}/recommendations/top`, { limit }),
  },

  couponTemplates: {
    page: (params: {
      page?: number;
      size?: number;
      status?: number;
      keyword?: string;
    }) =>
      get<MpPage<CouponTemplate>>(`${PROMOTION_BASE}/coupon-templates/page`, params),
    get: (id: number) =>
      get<CouponTemplate>(`${PROMOTION_BASE}/coupon-templates/${id}`),
    create: (payload: Partial<CouponTemplate>) =>
      post<CouponTemplate>(`${PROMOTION_BASE}/coupon-templates`, payload),
    update: (id: number, payload: Partial<CouponTemplate>) =>
      put<CouponTemplate>(`${PROMOTION_BASE}/coupon-templates/${id}`, payload),
    remove: (id: number) =>
      del<boolean>(`${PROMOTION_BASE}/coupon-templates/${id}`),
  },

  /**
   * 秒杀场次管理（后台）；买家侧 active/check-stock/purchase 仍在 promotionApi.flashSales。
   */
  flashSalesAdmin: {
    page: (params: {
      page?: number;
      size?: number;
      status?: number;
      productId?: number;
    }) => get<MpPage<FlashSale>>(`${PROMOTION_BASE}/flash-sales/page`, params),
    get: (id: number) => get<FlashSale>(`${PROMOTION_BASE}/flash-sales/${id}`),
    create: (payload: Partial<FlashSale>) =>
      post<FlashSale>(`${PROMOTION_BASE}/flash-sales`, payload),
    update: (id: number, payload: Partial<FlashSale>) =>
      put<FlashSale>(`${PROMOTION_BASE}/flash-sales/${id}`, payload),
    updateStatus: (id: number, status: number) =>
      put<FlashSale>(`${PROMOTION_BASE}/flash-sales/${id}/status`, null, {
        status,
      }),
    remove: (id: number) => del<boolean>(`${PROMOTION_BASE}/flash-sales/${id}`),
  },
};

export const paymentConfigApi = {
  channels: {
    page: (params: {
      page?: number;
      size?: number;
      channelName?: string;
      status?: number;
    }) => get<MpPage<ChannelConfig>>(`${PAYMENT_CHANNEL_BASE}/page`, params),
    detail: (id: number) =>
      get<ChannelConfig>(`${PAYMENT_CHANNEL_BASE}/detail/${id}`),
    create: (payload: Partial<ChannelConfig> & { appSecret?: string }) =>
      post<ChannelConfig>(`${PAYMENT_CHANNEL_BASE}`, payload),
    update: (id: number, payload: Partial<ChannelConfig> & { appSecret?: string }) =>
      put<ChannelConfig>(`${PAYMENT_CHANNEL_BASE}/${id}`, payload),
    remove: (id: number) => del<boolean>(`${PAYMENT_CHANNEL_BASE}/${id}`),
  },

  reconciliations: {
    page: (params: {
      page?: number;
      size?: number;
      channel?: string;
      from?: string;
      to?: string;
    }) => get<MpPage<Reconciliation>>(`${PAYMENT_RECON_BASE}/page`, params),
    byDate: (reconDate: string) =>
      get<Reconciliation[]>(`${PAYMENT_RECON_BASE}/date/${reconDate}`),
    save: (payload: Partial<Reconciliation>) =>
      post<Reconciliation>(PAYMENT_RECON_BASE, payload),
    remove: (id: number) => del<boolean>(`${PAYMENT_RECON_BASE}/${id}`),
  },
};

export const orderSubResourceApi = {
  payments: {
    list: (orderNo: string) =>
      get<OcOrderPaymentRecord[]>(
        `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/payments`
      ),
    record: (orderNo: string, payload: Partial<OcOrderPaymentRecord>) =>
      post<OcOrderPaymentRecord>(
        `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/payments`,
        payload
      ),
  },

  logistics: {
    list: (orderNo: string) =>
      get<OcOrderLogistics[]>(
        `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/logistics`
      ),
    record: (orderNo: string, payload: Partial<OcOrderLogistics>) =>
      post<OcOrderLogistics>(
        `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/logistics`,
        payload
      ),
  },

  history: {
    list: (orderNo: string) =>
      get<OcOrderStateHistory[]>(
        `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/history`
      ),
    append: (
      orderNo: string,
      payload: {
        fromState?: string;
        toState: string;
        operator?: string;
        reason?: string;
      }
    ) =>
      post<OcOrderStateHistory>(
        `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/history`,
        payload
      ),
  },

  events: {
    list: (orderNo: string) =>
      get<OcOrderEvent[]>(
        `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/events`
      ),
    page: (params: {
      page?: number;
      size?: number;
      orderNo?: string;
      eventType?: string;
    }) => get<MpPage<OcOrderEvent>>(`${ORDER_CENTER_BASE}/events/page`, params),
    append: (
      orderNo: string,
      payload: { eventId?: string; eventType: string; data?: Record<string, unknown> }
    ) =>
      post<OcOrderEvent>(
        `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/events`,
        payload
      ),
  },

  splits: {
    list: (orderNo: string) =>
      get<OcOrderSplit[]>(
        `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/splits`
      ),
    page: (params: {
      page?: number;
      size?: number;
      parentOrderNo?: string;
      splitType?: string;
    }) => get<MpPage<OcOrderSplit>>(`${ORDER_CENTER_BASE}/splits/page`, params),
    create: (
      orderNo: string,
      payload: { childOrderNo: string; splitType?: string; splitReason?: string }
    ) =>
      post<OcOrderSplit>(
        `${ORDER_CENTER_BASE}/${encodeURIComponent(orderNo)}/splits`,
        payload
      ),
  },
};

export const fulfillmentConfigApi = {
  threePl: {
    pageConfigs: (params: {
      page?: number;
      size?: number;
      providerName?: string;
      status?: number;
    }) => get<MpPage<ThreePlConfig>>(`${FULFILLMENT_BASE}/3pl/configs/page`, params),
    createConfig: (payload: Partial<ThreePlConfig> & { apiSecret?: string }) =>
      post<ThreePlConfig>(`${FULFILLMENT_BASE}/3pl/configs`, payload),
    updateConfig: (
      id: number,
      payload: Partial<ThreePlConfig> & { apiSecret?: string }
    ) => put<ThreePlConfig>(`${FULFILLMENT_BASE}/3pl/configs/${id}`, payload),
    removeConfig: (id: number) =>
      del<boolean>(`${FULFILLMENT_BASE}/3pl/configs/${id}`),
    pageOrders: (params: {
      page?: number;
      size?: number;
      fulfillmentNo?: string;
      status?: number;
    }) => get<MpPage<ThreePlOrder>>(`${FULFILLMENT_BASE}/3pl/orders/page`, params),
    createOrder: (payload: Partial<ThreePlOrder>) =>
      post<ThreePlOrder>(`${FULFILLMENT_BASE}/3pl/orders`, payload),
    updateOrder: (id: number, payload: Partial<ThreePlOrder>) =>
      put<ThreePlOrder>(`${FULFILLMENT_BASE}/3pl/orders/${id}`, payload),
    removeOrder: (id: number) =>
      del<boolean>(`${FULFILLMENT_BASE}/3pl/orders/${id}`),
  },

  dropship: {
    pageConfigs: (params: {
      page?: number;
      size?: number;
      supplierId?: number;
      productId?: number;
      status?: number;
    }) =>
      get<MpPage<DropshipConfig>>(
        `${FULFILLMENT_BASE}/dropship/configs/page`,
        params
      ),
    createConfig: (payload: Partial<DropshipConfig>) =>
      post<DropshipConfig>(`${FULFILLMENT_BASE}/dropship/configs`, payload),
    updateConfig: (id: number, payload: Partial<DropshipConfig>) =>
      put<DropshipConfig>(`${FULFILLMENT_BASE}/dropship/configs/${id}`, payload),
    removeConfig: (id: number) =>
      del<boolean>(`${FULFILLMENT_BASE}/dropship/configs/${id}`),
    pageOrders: (params: {
      page?: number;
      size?: number;
      fulfillmentNo?: string;
      status?: number;
    }) =>
      get<MpPage<DropshipOrder>>(
        `${FULFILLMENT_BASE}/dropship/orders/page`,
        params
      ),
    createOrder: (payload: Partial<DropshipOrder>) =>
      post<DropshipOrder>(`${FULFILLMENT_BASE}/dropship/orders`, payload),
    updateOrder: (id: number, payload: Partial<DropshipOrder>) =>
      put<DropshipOrder>(`${FULFILLMENT_BASE}/dropship/orders/${id}`, payload),
    removeOrder: (id: number) =>
      del<boolean>(`${FULFILLMENT_BASE}/dropship/orders/${id}`),
  },

  routingRules: {
    page: (params: {
      page?: number;
      size?: number;
      ruleType?: string;
      status?: number;
    }) => get<MpPage<RoutingRule>>(`${FULFILLMENT_BASE}/routing-rules/page`, params),
    active: () => get<RoutingRule[]>(`${FULFILLMENT_BASE}/routing-rules/active`),
    create: (payload: Partial<RoutingRule>) =>
      post<RoutingRule>(`${FULFILLMENT_BASE}/routing-rules`, payload),
    update: (id: number, payload: Partial<RoutingRule>) =>
      put<RoutingRule>(`${FULFILLMENT_BASE}/routing-rules/${id}`, payload),
    remove: (id: number) =>
      del<boolean>(`${FULFILLMENT_BASE}/routing-rules/${id}`),
    resolve: (context: Record<string, unknown> = {}) =>
      post<Record<string, unknown>>(
        `${FULFILLMENT_BASE}/routing-rules/resolve`,
        context
      ),
  },
};

/**
 * 直播域：直播间、小黄车商品、礼物目录、互动消息、评价与打赏。
 * 管理端端点带 `live:*` 权限码，买家自助端点只认登录态与本人所有权。
 * 主键是字符串形式的雪花 ID，路径拼接原样透传，不做数值转换。
 */
export const liveApi = {
  rooms: {
    page: (params: {
      page?: number;
      size?: number;
      status?: string;
      keyword?: string;
      anchorId?: string;
    }) => get<MpPage<LiveRoom>>(`${LIVE_BASE}/rooms/page`, params),
    detail: (id: string) =>
      get<LiveRoomDetail>(`${LIVE_BASE}/rooms/detail/${id}`),
    publicDetail: (roomId: string) =>
      get<LiveRoomDetail>(`${LIVE_BASE}/rooms/${roomId}/detail`),
    create: (payload: Partial<LiveRoom>) =>
      post<LiveRoom>(`${LIVE_BASE}/rooms`, payload),
    update: (id: string, payload: Partial<LiveRoom>) =>
      put<LiveRoom>(`${LIVE_BASE}/rooms/${id}`, payload),
    remove: (id: string) => del<boolean>(`${LIVE_BASE}/rooms/${id}`),
    start: (id: string) => post<LiveRoom>(`${LIVE_BASE}/rooms/${id}/start`),
    end: (id: string) => post<LiveRoom>(`${LIVE_BASE}/rooms/${id}/end`),
    view: (roomId: string) =>
      post<number>(`${LIVE_BASE}/rooms/${roomId}/view`),
    like: (roomId: string) =>
      post<number>(`${LIVE_BASE}/rooms/${roomId}/like`),
  },

  products: {
    page: (
      roomId: string,
      params: { page?: number; size?: number; status?: string }
    ) =>
      get<MpPage<LiveProductLink>>(
        `${LIVE_BASE}/rooms/${roomId}/products/page`,
        params
      ),
    create: (roomId: string, payload: Partial<LiveProductLink>) =>
      post<LiveProductLink>(`${LIVE_BASE}/rooms/${roomId}/products`, payload),
    update: (id: string, payload: Partial<LiveProductLink>) =>
      put<LiveProductLink>(`${LIVE_BASE}/live-products/${id}`, payload),
    pin: (id: string, pinned: boolean) =>
      postQuery<LiveProductLink>(`${LIVE_BASE}/live-products/${id}/pin`, {
        pinned,
      }),
    remove: (id: string) => del<boolean>(`${LIVE_BASE}/live-products/${id}`),
    click: (id: string) =>
      post<LiveProductLink>(`${LIVE_BASE}/live-products/${id}/click`),
  },

  gifts: {
    page: (params: {
      page?: number;
      size?: number;
      enabled?: boolean;
      keyword?: string;
    }) => get<MpPage<LiveGift>>(`${LIVE_BASE}/gifts/page`, params),
    catalog: () => get<LiveGift[]>(`${LIVE_BASE}/gift-catalog`),
    create: (payload: Partial<LiveGift>) =>
      post<LiveGift>(`${LIVE_BASE}/gifts`, payload),
    update: (id: string, payload: Partial<LiveGift>) =>
      put<LiveGift>(`${LIVE_BASE}/gifts/${id}`, payload),
    remove: (id: string) => del<boolean>(`${LIVE_BASE}/gifts/${id}`),
  },

  messages: {
    list: (roomId: string, params?: { afterId?: string; limit?: number }) =>
      get<LiveMessage[]>(`${LIVE_BASE}/rooms/${roomId}/messages`, params),
    post: (roomId: string, payload: { content: string; productId?: string }) =>
      post<LiveMessage>(`${LIVE_BASE}/rooms/${roomId}/messages`, payload),
  },

  reviews: {
    page: (params: {
      page?: number;
      size?: number;
      roomId?: string;
      status?: string;
    }) => get<MpPage<LiveReview>>(`${LIVE_BASE}/reviews/page`, params),
    publicPage: (roomId: string, params: { page?: number; size?: number }) =>
      get<MpPage<LiveReview>>(`${LIVE_BASE}/rooms/${roomId}/reviews`, params),
    moderate: (id: string, status: string, reason?: string) =>
      postQuery<LiveReview>(
        `${LIVE_BASE}/reviews/${id}/moderate`,
        reason ? { status, reason } : { status }
      ),
    reply: (id: string, content: string) =>
      post<LiveReview>(`${LIVE_BASE}/reviews/${id}/reply`, { content }),
    remove: (id: string) => del<boolean>(`${LIVE_BASE}/reviews/${id}`),
  },

  tips: {
    page: (params: {
      page?: number;
      size?: number;
      roomId?: string;
      userId?: string;
      status?: string;
    }) => get<MpPage<LiveTip>>(`${LIVE_BASE}/tips/page`, params),
    byNo: (tipNo: string) =>
      get<LiveTip>(`${LIVE_BASE}/tips/${encodeURIComponent(tipNo)}`),
    rank: (roomId: string, limit = 10) =>
      get<LiveTipRankItem[]>(`${LIVE_BASE}/rooms/${roomId}/tips/rank`, {
        limit,
      }),
    create: (roomId: string, payload: CreateLiveTipPayload) =>
      post<LiveTip>(`${LIVE_BASE}/rooms/${roomId}/tips`, payload),
  },
};
