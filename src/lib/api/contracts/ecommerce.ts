/**
 * DTOs for the e-commerce layer (scm-member / scm-mall / scm-promotion /
 * scm-payment / scm-order-center / scm-fulfillment / scm-search).
 *
 * These services return raw entities and MyBatis-Plus `Page` echoes rather
 * than `ApiResponse<T>`; `unwrap()` in `../envelope` passes them through.
 */

export interface EcomMember {
  id: number;
  tenantId?: string;
  userId: string;
  memberNo: string;
  nickname?: string;
  avatar?: string;
  gender?: number;
  birthday?: string;
  memberLevel?: number;
  points?: number;
  totalSpent?: number;
  status?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface MemberAddress {
  id: number;
  tenantId?: string;
  userId: string;
  receiverName: string;
  phone: string;
  province?: string;
  city?: string;
  district?: string;
  detailAddress?: string;
  isDefault?: boolean;
  createdAt?: string;
}

export interface MemberPointsLog {
  id: number;
  userId: string;
  points: number;
  type?: string;
  source?: string;
  orderNo?: string;
  description?: string;
  createdAt?: string;
}

export interface MemberRegisterPayload {
  userId: string;
  nickname?: string;
  avatar?: string;
}

export interface MemberProfilePayload {
  nickname?: string;
  avatar?: string;
  gender?: number;
  birthday?: string;
}

export interface MemberAddressPayload {
  receiverName: string;
  phone: string;
  province?: string;
  city?: string;
  district?: string;
  detailAddress?: string;
  isDefault?: boolean;
}

export interface PointsPayload {
  points: number;
  source?: string;
  orderNo?: string;
  description?: string;
}

export interface CartItem {
  id: number;
  userId: string;
  skuId: number;
  productId: number;
  quantity: number;
  selected?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AddToCartPayload {
  userId: string;
  productId: number;
  skuId: number;
  quantity: number;
}

export interface Review {
  id: number;
  userId: string;
  productId: number;
  skuId?: number;
  orderNo?: string;
  rating?: number;
  content?: string;
  imagesJson?: string;
  isAnonymous?: boolean;
  status?: number;
  createdAt?: string;
}

export interface ReviewPayload {
  userId: string;
  productId: number;
  skuId?: number;
  orderNo?: string;
  rating: number;
  content: string;
  isAnonymous?: boolean;
}

export interface Seller {
  id: number;
  sellerName: string;
  sellerType?: string;
  contactName?: string;
  contactPhone?: string;
  licenseNo?: string;
  licenseImage?: string;
  status?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Coupon {
  id: number;
  templateId: number;
  userId: string;
  couponCode: string;
  status?: number;
  usedAt?: string;
  orderNo?: string;
  createdAt?: string;
}

export interface CouponTemplate {
  id: number;
  templateName: string;
  couponType?: string;
  discountValue?: number;
  minAmount?: number;
  maxDiscount?: number;
  totalCount?: number;
  issuedCount?: number;
  startTime?: string;
  endTime?: string;
  status?: number;
  createdAt?: string;
}

export interface CouponIssuePayload {
  userId: string;
  templateId: number;
}

export interface CouponVerifyPayload {
  userId: string;
  couponCode: string;
  orderAmount: number;
}

export interface CouponUsePayload {
  couponCode: string;
  orderNo: string;
}

export interface FlashSale {
  id: number;
  activityId: number;
  productId: number;
  skuId: number;
  originalPrice?: number;
  flashPrice?: number;
  flashStock?: number;
  soldCount?: number;
  startTime?: string;
  endTime?: string;
  status?: number;
}

export interface GroupBuy {
  id: number;
  activityId: number;
  productId: number;
  skuId: number;
  groupPrice?: number;
  groupSize?: number;
  currentSize?: number;
  expireTime?: string;
  status?: number;
  createdAt?: string;
}

export interface GroupBuyMember {
  id: number;
  groupBuyId: number;
  userId: string;
  orderNo?: string;
  status?: number;
  joinedAt?: string;
}

export interface CreateGroupBuyPayload {
  userId: number;
  activityId: number;
  productId: number;
  skuId: number;
}

export interface PaymentOrderDTO {
  id: number;
  paymentNo: string;
  orderNo: string;
  userId: string;
  amount: number;
  currency?: string;
  paymentMethod?: string;
  paymentChannel?: string;
  status?: number;
  transactionId?: string;
  paidAt?: string;
  callbackUrl?: string;
  notifyUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatePaymentPayload {
  orderNo: string;
  userId: string;
  amount: number;
  paymentChannel: string;
}

export interface PaymentRefundDTO {
  id: number;
  refundNo: string;
  paymentNo: string;
  orderNo: string;
  userId: string;
  refundAmount: number;
  refundReason?: string;
  status?: number;
  refundedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRefundPayload {
  paymentNo: string;
  orderNo: string;
  userId: string;
  amount: number;
  reason?: string;
}

export interface OcOrder {
  id: number;
  tenantId?: string;
  orderNo: string;
  parentOrderNo?: string;
  channel?: string;
  orderType?: string;
  userId: string;
  sellerId?: number;
  status?: number;
  totalAmount?: number;
  discountAmount?: number;
  payableAmount?: number;
  paidAmount?: number;
  shippingFee?: number;
  receiverName?: string;
  receiverPhone?: string;
  receiverAddress?: string;
  remark?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface OcOrderItem {
  id?: number;
  orderNo?: string;
  productId?: number;
  skuId?: number;
  productName?: string;
  skuName?: string;
  price?: number;
  quantity: number;
  discountAmount?: number;
  payableAmount?: number;
  sellerId?: number;
  status?: number;
  createdAt?: string;
}

export interface FulfillmentOrder {
  id: number;
  fulfillmentNo: string;
  orderNo: string;
  userId: string;
  status?: number;
  fulfillmentType?: string;
  warehouseId?: number;
  shippingMethod?: string;
  receiverName?: string;
  receiverPhone?: string;
  receiverAddress?: string;
  totalItems?: number;
  totalWeight?: number;
  shippingFee?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateFulfillmentPayload {
  orderNo: string;
  userId: string;
  fulfillmentType: string;
}

export interface Tracking {
  id?: number;
  fulfillmentNo: string;
  trackingNo?: string;
  carrier?: string;
  status?: string;
  location?: string;
  description?: string;
  eventTime?: string;
  createdAt?: string;
}

export interface ProductDocument {
  id?: string;
  productId: number;
  sellerId?: number;
  title: string;
  subtitle?: string;
  description?: string;
  categoryId?: number;
  categoryPath?: string;
  brandId?: number;
  brandName?: string;
  price?: number;
  originalPrice?: number;
  salesCount?: number;
  rating?: number;
  reviewCount?: number;
  mainImage?: string;
  images?: string[];
  tags?: string[];
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

/* ------------------------------------------------------------------ */
/* 2026-12 补齐：此前已建表但无接口的资源                               */
/* ------------------------------------------------------------------ */

export interface SellerShop {
  id: number;
  tenantId?: string;
  sellerId: number;
  shopName: string;
  shopLogo?: string;
  shopDescription?: string;
  categoryIds?: number[];
  status?: number;
  createdAt?: string;
}

export interface ProductDisplay {
  id: number;
  tenantId?: string;
  productId: number;
  sellerId?: number;
  title: string;
  subtitle?: string;
  mainImage?: string;
  imagesJson?: string[];
  priceRange?: string;
  salesCount?: number;
  reviewCount?: number;
  rating?: number;
  status?: number;
  createdAt?: string;
}

export interface ReviewReply {
  id: number;
  reviewId: number;
  sellerId?: number;
  content: string;
  createdAt?: string;
}

export interface Favorite {
  id: number;
  userId: string;
  productId: number;
  createdAt?: string;
}

export interface BrowsingHistory {
  id: number;
  userId: string;
  productId: number;
  categoryId?: number;
  createdAt?: string;
}

export interface Bundle {
  id: number;
  bundleName?: string;
  bundleType?: string;
  discountType?: string;
  discountValue?: number;
  minQuantity?: number;
  status?: number;
  createdAt?: string;
}

export interface BundleItem {
  id?: number;
  bundleId?: number;
  productId: number;
  skuId?: number;
  quantity?: number;
  isRequired?: boolean;
}

export interface TieredPricing {
  id: number;
  activityId?: number;
  productId: number;
  minQuantity: number;
  maxQuantity?: number;
  unitPrice?: number;
  discountRate?: number;
}

export interface RecommendationLog {
  id: number;
  userId?: string;
  productId?: number;
  recommendationType?: string;
  score?: number;
  position?: number;
  clicked?: boolean;
  createdAt?: string;
}

export interface AbTest {
  id: number;
  testName?: string;
  testType?: string;
  variantsJson?: Record<string, unknown>;
  trafficSplit?: Record<string, unknown>;
  status?: number;
  startTime?: string;
  endTime?: string;
  createdAt?: string;
}

export interface AbTestAssignment {
  id: number;
  testId: number;
  userId: string;
  variant?: string;
  assignedAt?: string;
}

export interface ChannelConfig {
  id: number;
  channelName: string;
  channelType?: string;
  appId?: string;
  merchantId?: string;
  callbackUrl?: string;
  status?: number;
  createdAt?: string;
}

export interface Reconciliation {
  id: number;
  reconDate: string;
  channel: string;
  totalCount?: number;
  totalAmount?: number;
  successCount?: number;
  successAmount?: number;
  diffCount?: number;
  diffAmount?: number;
  status?: number;
  createdAt?: string;
}

export interface OcOrderPaymentRecord {
  id: number;
  orderNo?: string;
  paymentNo?: string;
  paymentMethod?: string;
  amount?: number;
  status?: number;
  paidAt?: string;
  createdAt?: string;
}

export interface OcOrderLogistics {
  id: number;
  orderNo?: string;
  logisticsNo?: string;
  carrier?: string;
  trackingNo?: string;
  status?: number;
  shippedAt?: string;
  deliveredAt?: string;
  createdAt?: string;
}

export interface OcOrderStateHistory {
  id: number;
  orderNo?: string;
  fromState?: string;
  toState: string;
  operator?: string;
  reason?: string;
  createdAt?: string;
}

export interface OcOrderEvent {
  id: number;
  eventId: string;
  orderNo?: string;
  eventType: string;
  eventDataJson?: Record<string, unknown>;
  version?: number;
  createdAt?: string;
}

export interface OcOrderSplit {
  id: number;
  parentOrderNo: string;
  childOrderNo: string;
  splitType?: string;
  splitReason?: string;
  createdAt?: string;
}

export interface ThreePlConfig {
  id: number;
  providerName: string;
  providerType?: string;
  apiUrl?: string;
  apiKey?: string;
  supportedServices?: string[];
  status?: number;
  createdAt?: string;
}

export interface ThreePlOrder {
  id: number;
  fulfillmentNo: string;
  providerId?: number;
  providerOrderNo?: string;
  serviceType?: string;
  estimatedFee?: number;
  actualFee?: number;
  status?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DropshipConfig {
  id: number;
  supplierId: number;
  productId: number;
  minQuantity?: number;
  leadTime?: number;
  shippingMethod?: string;
  status?: number;
  createdAt?: string;
}

export interface DropshipOrder {
  id: number;
  fulfillmentNo: string;
  supplierId?: number;
  supplierOrderNo?: string;
  status?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoutingRule {
  id: number;
  ruleName?: string;
  ruleType?: string;
  conditionsJson?: Record<string, unknown>;
  priority?: number;
  warehouseId?: number;
  status?: number;
  createdAt?: string;
}
/**
 * 直播域（ecom-live）。房间状态由开播/下播驱动：PENDING → LIVE → ENDED；
 * 小黄车商品 ON_SHELF/OFF_SHELF，评价 PENDING/APPROVED/REJECTED，
 * 打赏 PENDING/PAID/CANCELLED/REFUNDED。
 *
 * 主键是 18 位雪花 ID，超出 JS 安全整数范围，服务端按字符串返回；
 * 所有 id/外键都声明为 string，且不要用 Number() 互相转换。
 */
export interface LiveRoom {
  id: string;
  roomNo?: string;
  title: string;
  coverUrl?: string;
  description?: string;
  anchorId?: string;
  anchorName?: string;
  status?: string;
  scheduledStartAt?: string;
  startedAt?: string;
  endedAt?: string;
  viewerCount?: number;
  peakViewerCount?: number;
  likeCount?: number;
  tipTotalAmount?: number;
  tipCount?: number;
  ratingAvg?: number;
  reviewCount?: number;
  replayUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** 小黄车里的一个商品位，只带讲解所需的最小快照。 */
export interface LiveProductLink {
  id: string;
  roomId?: string;
  productId?: string;
  skuId?: string;
  productName?: string;
  skuName?: string;
  imageUrl?: string;
  price?: number;
  originalPrice?: number;
  stock?: number;
  sortOrder?: number;
  status?: string;
  pinned?: boolean;
  clickCount?: number;
  soldCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface LiveGift {
  id: string;
  name: string;
  iconUrl?: string;
  price?: number;
  currency?: string;
  sortOrder?: number;
  enabled?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/** 互动消息类型：CHAT 弹幕、GIFT 礼物、SYSTEM 系统、PRODUCT 讲解。 */
export interface LiveMessage {
  id: string;
  roomId?: string;
  userId?: string;
  nickname?: string;
  content?: string;
  type?: string;
  productId?: string;
  createdAt?: string;
}

export interface LiveReview {
  id: string;
  roomId?: string;
  userId?: string;
  orderNo?: string;
  productId?: string;
  rating?: number;
  content?: string;
  images?: string[];
  anonymous?: boolean;
  status?: string;
  rejectReason?: string;
  replyContent?: string;
  repliedAt?: string;
  createdAt?: string;
}

export interface LiveTip {
  id: string;
  tipNo?: string;
  roomId?: string;
  giftId?: string;
  giftName?: string;
  userId?: string;
  quantity?: number;
  amount?: number;
  status?: string;
  paymentNo?: string;
  paymentChannel?: string;
  transactionId?: string;
  message?: string;
  createdAt?: string;
  paidAt?: string;
}

/** 打赏榜单项：同一用户在一场直播内的打赏汇总。 */
export interface LiveTipRankItem {
  userId: string;
  totalAmount?: number;
  quantity?: number;
  tipCount?: number;
}

/** 直播间聚合视图：房间信息 + 小黄车商品 + 当前讲解位。 */
export interface LiveRoomDetail {
  room: LiveRoom;
  products?: LiveProductLink[];
  pinnedProductId?: string | null;
}

export interface CreateLiveTipPayload {
  giftId: string;
  quantity?: number;
  paymentChannel?: string;
  message?: string;
  idempotencyKey?: string;
}
