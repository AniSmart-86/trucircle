import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || (user.role !== "ADMIN" && user.role !== "SUPERADMIN") || !user.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const associationId = user.associationId;

    // 1. Get current yearly price configured by Superadmin
    let yearlyPrice = 5000;
    const priceSetting = await prisma.platformSetting.findUnique({
      where: { key: "YEARLY_SUBSCRIPTION_PRICE" },
    });
    if (priceSetting && !isNaN(parseFloat(priceSetting.value))) {
      yearlyPrice = parseFloat(priceSetting.value);
    } else {
      const plan = await prisma.subscriptionPlan.findFirst({
        where: { name: { contains: "Yearly", mode: "insensitive" } },
      });
      if (plan && plan.annualPrice) {
        yearlyPrice = plan.annualPrice;
      }
    }

    const monthlyEquivalent = parseFloat((yearlyPrice / 12).toFixed(2));

    // 2. Fetch Association details and active subscription
    const [association, activeSubscription, memberCount, pendingInviteCount, payments] =
      await Promise.all([
        prisma.association.findUnique({
          where: { id: associationId },
        }),
        prisma.subscription.findFirst({
          where: {
            associationId,
            status: "ACTIVE",
            currentPeriodEnd: { gt: new Date() },
          },
          orderBy: { currentPeriodEnd: "desc" },
        }),
        prisma.user.count({
          where: {
            associationId,
            role: "MEMBER",
            status: { not: "DEACTIVATED" },
          },
        }),
        prisma.invitation.count({
          where: {
            associationId,
            status: "PENDING",
            expiresAt: { gt: new Date() },
          },
        }),
        prisma.subscriptionPayment.findMany({
          where: { associationId },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
      ]);

    const isSubscribed = Boolean(activeSubscription);
    const freeLimit = 10;
    const totalMembersUsed = memberCount + pendingInviteCount;

    return NextResponse.json({
      association: {
        id: association?.id,
        name: association?.name,
        currencySymbol: association?.currencySymbol || "₦",
      },
      subscription: activeSubscription
        ? {
            id: activeSubscription.id,
            status: activeSubscription.status,
            billingCycle: activeSubscription.billingCycle,
            currentPeriodStart: activeSubscription.currentPeriodStart,
            currentPeriodEnd: activeSubscription.currentPeriodEnd,
            daysLeft: Math.max(
              0,
              Math.ceil(
                (new Date(activeSubscription.currentPeriodEnd).getTime() - Date.now()) /
                  (1000 * 60 * 60 * 24)
              )
            ),
          }
        : null,
      isSubscribed,
      planDetails: {
        name: "UTUEGO Yearly Subscription",
        yearlyPrice,
        monthlyEquivalent,
        billingCycle: "YEARLY",
        freeLimit,
        features: [
          "10 Members Free forever",
          "Unlimited members above 10 with active subscription",
          "Daily, Monthly, and Custom Contribution tracking",
          "Secure Receipt Inspection & Verification",
          "Double-entry Financial Ledgers & Statements",
          "Excel (XLSX) Data Exports",
          "Announcements and Meeting Tracking",
        ],
      },
      memberUsage: {
        memberCount,
        pendingInviteCount,
        totalUsed: totalMembersUsed,
        freeLimit,
        isLimitReached: !isSubscribed && totalMembersUsed >= freeLimit,
      },
      payments,
    });
  } catch (err: any) {
    console.error("Subscription details fetch error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to load subscription details" },
      { status: 500 }
    );
  }
}
