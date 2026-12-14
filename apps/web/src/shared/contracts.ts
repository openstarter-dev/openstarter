export type IsoTimestamp = string;

export interface StatusDto {
  readonly status: "ok";
  readonly timestamp: IsoTimestamp;
  readonly version: string;
}

export interface UserProfileDto {
  readonly createdAt: IsoTimestamp | null;
  readonly email: string;
  readonly id: string;
  readonly name: string;
}

export type UserPlanType = "none" | "trial" | "expired" | "member";

export interface UserPlanDto {
  readonly plan: UserPlanType;
  readonly trialEndsAt?: IsoTimestamp;
}

export interface SubscriptionStatusDto {
  readonly hasSubscription: boolean;
  readonly nextBillingDate: IsoTimestamp | null;
  readonly planName: string | null;
  readonly status: string | null;
}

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

export interface CheckoutResponseDto {
  readonly checkoutUrl?: string;
  readonly orderNo: string;
  readonly provider: string;
  readonly qrData?: string;
}

export interface BillingPortalDto {
  readonly billingUrl: string;
}

export interface TicketSummaryDto {
  readonly createdAt: IsoTimestamp;
  readonly id: string;
  readonly latestReply: string | null;
  readonly status: string;
  readonly title: string;
  readonly updatedAt: IsoTimestamp;
  readonly userId: string;
}
