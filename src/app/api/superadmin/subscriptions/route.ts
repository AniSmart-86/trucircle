import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || user.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // 1. Get current configured yearly subscription price
    let yearlyPrice = 5000;
    const priceSetting = await prisma.platformSetting.findUnique({
      where: { key: "YEARLY_SUBSCRIPTION_PRICE" },
    });
    if (priceSetting && !isNaN(parseFloat(priceSetting.value))) {
      yearlyPrice = parseFloat(priceSetting.value);
    }

    const monthlyEquivalent = parseFloat((yearlyPrice / 12).toFixed(2));

    // 2. Fetch plans & subscription statistics
    const [totalAssociations, subscribedAssociations, recentPayments] = await Promise.all([
      prisma.association.count(),
      prisma.subscription.count({
        where: {
          status: "ACTIVE",
          currentPeriodEnd: { gt: new Date() },
        },
      }),
      prisma.subscriptionPayment.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          association: { select: { id: true, name: true, code: true } },
        },
      }),
    ]);

    const plans = [
      {
        id: "free",
        name: "Community Free Tier",
        monthlyPrice: 0,
        annualPrice: 0,
        maxMembers: 10,
        billingCycle: "FREE",
        description: "Free forever for associations with up to 10 members.",
        features: [
          "Up to 10 members free",
          "Daily, Monthly, and One-off contributions",
          "Receipt upload & admin verification",
          "Standard statements & exports",
        ],
      },
      {
        id: "yearly-unlimited",
        name: "Akawo Yearly Subscription",
        monthlyPrice: monthlyEquivalent,
        annualPrice: yearlyPrice,
        maxMembers: "Unlimited",
        billingCycle: "YEARLY",
        description: "Billed annually. Unlimited members for growing associations.",
        features: [
          "Unlimited members above 10",
          "Paystack automated checkout & renewal",
          "Double-entry ledgers & full financial audit trail",
          "Excel (XLSX) exports & Member statements",
          "Meeting dues & attendance tracking",
          "Direct priority support",
        ],
      },
    ];

    return NextResponse.json({
      yearlyPrice,
      monthlyEquivalent,
      plans,
      stats: {
        totalAssociations,
        subscribedAssociations,
        freeAssociations: Math.max(0, totalAssociations - subscribedAssociations),
        estimatedAnnualRevenue: subscribedAssociations * yearlyPrice,
      },
      recentPayments,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load plans" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || user.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { yearlyPrice } = await req.json();
    const numericPrice = parseFloat(yearlyPrice);

    if (isNaN(numericPrice) || numericPrice <= 0) {
      return NextResponse.json(
        { error: "Please enter a valid positive subscription price in Naira." },
        { status: 400 }
      );
    }

    // Save to PlatformSetting
    await prisma.platformSetting.upsert({
      where: { key: "YEARLY_SUBSCRIPTION_PRICE" },
      update: { value: numericPrice.toString() },
      create: {
        key: "YEARLY_SUBSCRIPTION_PRICE",
        value: numericPrice.toString(),
        label: "Default Yearly Subscription Price (₦)",
      },
    });

    // Also update any existing SubscriptionPlan
    const plan = await prisma.subscriptionPlan.findFirst({
      where: { name: { contains: "Yearly", mode: "insensitive" } },
    });

    if (plan) {
      await prisma.subscriptionPlan.update({
        where: { id: plan.id },
        data: {
          annualPrice: numericPrice,
          monthlyPrice: parseFloat((numericPrice / 12).toFixed(2)),
        },
      });
    }

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "SUBSCRIPTION_PRICE_UPDATED",
        details: JSON.stringify({
          newYearlyPrice: numericPrice,
          monthlyEquivalent: (numericPrice / 12).toFixed(2),
        }),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Yearly subscription price successfully updated to ₦${numericPrice.toLocaleString()} (approx. ₦${(numericPrice / 12).toFixed(2)}/mo)`,
      yearlyPrice: numericPrice,
      monthlyEquivalent: parseFloat((numericPrice / 12).toFixed(2)),
    });
  } catch (err: any) {
    console.error("Update subscription price error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update subscription price" },
      { status: 500 }
    );
  }
}
