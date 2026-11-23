export type UserRole = "SUPERADMIN" | "ADMIN" | "MEMBER";

export type AccountStatus = "ACTIVE" | "PENDING_INVITATION" | "SUSPENDED" | "DEACTIVATED";

export type DepositStatus = "PENDING" | "APPROVED" | "REJECTED";

export type DeductionType = "MEMBER_BALANCE" | "GROUP_FUNDS" | "BOTH";

export type CategoryFrequency = "DAILY" | "MONTHLY" | "QUARTERLY" | "ANNUAL" | "ONE_OFF";

export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export type AnnouncementPriority = "NORMAL" | "HIGH" | "URGENT";

export type SubscriptionStatus = "ACTIVE" | "TRIAL" | "EXPIRED" | "CANCELLED";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: AccountStatus;
  avatarUrl?: string | null;
  phone?: string | null;
  associationId?: string | null;
  associationName?: string | null;
  associationCode?: string | null;
  sessionId?: string;
}

export interface FinancialSummary {
  myTotalContributions: number;
  totalGroupContributions: number;
  totalPlatformFees: number;
  myTotalDeductions: number;
  totalApprovedDeposits: number;
  totalPendingDeposits: number;
  totalRejectedDeposits: number;
  totalMembers: number;
  totalMeetingFees: number;
  netGroupFunds: number;
}
