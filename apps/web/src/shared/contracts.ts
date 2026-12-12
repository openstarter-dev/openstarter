// Zero-runtime type-only API response DTO contracts shared across non-web clients.
// 零运行时开销的纯类型 API 响应 DTO 契约，供 Mobile/Extension/Mini-App/Desktop 等非 Web 客户端共享，
// 在不引入 @openstarter/api 服务端依赖图的前提下保持跨端字段契约一致。

// Serialized ISO-8601 timestamp string returned by JSON endpoints.
// JSON 接口序列化后的 ISO-8601 时间戳字符串。
export type IsoTimestamp = string;

// GET /api/status
// 服务健康检查响应 DTO。
export interface StatusDto {
  readonly status: "ok";
  readonly timestamp: IsoTimestamp;
  readonly version: string;
}

// GET / PATCH /api/profile
// 用户个人资料响应 DTO。
export interface UserProfileDto {
  readonly createdAt: IsoTimestamp | null;
  readonly email: string;
  readonly id: string;
  readonly name: string;
}

// GET /api/user/plan
// 用户当前套餐/试用计划状态 DTO。
export type UserPlanType = "none" | "trial" | "expired" | "member";

export interface UserPlanDto {
  readonly plan: UserPlanType;
  readonly trialEndsAt?: IsoTimestamp;
}

// GET /api/user/subscription
// 用户订阅视图 DTO。
export interface SubscriptionStatusDto {
  readonly hasSubscription: boolean;
  readonly nextBillingDate: IsoTimestamp | null;
  readonly planName: string | null;
  readonly status: string | null;
}

// GET /api/user/credits
// 用户积分流水条目与余额视图 DTO。
export interface CreditRecordDto {
  readonly createdAt: IsoTimestamp;
  readonly credits: number;
  readonly description: string | null;
  readonly expiresAt: IsoTimestamp | null;
  readonly id: string;
  readonly remainingCredits: number;
  readonly status: string;
  readonly transactionNo: string;
  readonly transactionScene: string | null;
  readonly transactionType: string;
}

export interface UserCreditsDto {
  readonly balance: number;
  readonly history: readonly CreditRecordDto[];
}

// GET /api/user/orders
// 用户订单摘要 DTO。
export interface OrderSummaryDto {
  readonly amount: number;
  readonly createdAt: IsoTimestamp;
  readonly currency: string;
  readonly description: string | null;
  readonly id: string;
  readonly orderNo: string;
  readonly paidAt: IsoTimestamp | null;
  readonly paymentProvider: string;
  readonly paymentType: string | null;
  readonly planName: string | null;
  readonly productId: string | null;
  readonly productName: string | null;
  readonly status: string;
}

// GET /api/user/dashboard-stats
// 用户工作台 30 天统计 DTO。
export interface DashboardTrendPointDto {
  readonly consumed: number;
  readonly date: string;
  readonly granted: number;
}

export interface DashboardSpendTotalDto {
  readonly currency: string;
  readonly total: number;
}

export interface DashboardStatsDto {
  readonly activeApiKeys: number;
  readonly balance: number;
  readonly creditsConsumed30d: number;
  readonly creditsGranted30d: number;
  readonly ordersCount: number;
  readonly paidOrdersCount: number;
  readonly spendTotal: DashboardSpendTotalDto | null;
  readonly trend: readonly DashboardTrendPointDto[];
}

// POST /api/checkout
// 创建支付会话响应 DTO。
export interface CheckoutResponseDto {
  readonly checkoutUrl?: string;
  readonly orderNo: string;
  readonly provider: string;
  readonly qrData?: string;
}

// POST /api/user/billing-portal
// 账单管理门户链接响应 DTO。
export interface BillingPortalDto {
  readonly billingUrl: string;
}

// GET /api/tickets
// 用户工单列表项 DTO。
export interface TicketSummaryDto {
  readonly createdAt: IsoTimestamp;
  readonly id: string;
  readonly latestReply: string | null;
  readonly status: string;
  readonly title: string;
  readonly updatedAt: IsoTimestamp;
  readonly userId: string;
}
