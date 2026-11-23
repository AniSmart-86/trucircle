import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { initializePaystackTransaction } from "@/lib/paystack";

export async function POST(req: NextRequest) {
  try {
    const admin = await getSessionUser(req);
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "SUPERADMIN") || !admin.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const association = await prisma.association.findUnique({
      where: { id: admin.associationId },
    });

    if (!association) {
      return NextResponse.json({ error: "Association not found" }, { status: 404 });
    }

    // 1. Get current yearly price configured by Superadmin
    let yearlyPrice = 5000;
    const priceSetting = await prisma.platformSetting.findUnique({
      where: { key: "YEARLY_SUBSCRIPTION_PRICE" },
    });
    if (priceSetting && !isNaN(parseFloat(priceSetting.value))) {
      yearlyPrice = parseFloat(priceSetting.value);
    }

    // 2. Generate unique reference
    const reference = `SUB-AKW-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`.toUpperCase();

    // 3. Callback URL for Paystack
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const callbackUrl = `${appUrl}/admin/subscription?reference=${reference}`;

    // 4. Create pending SubscriptionPayment record
    await prisma.subscriptionPayment.create({
      data: {
        reference,
        associationId: association.id,
        amount: yearlyPrice,
        currency: "NGN",
        status: "PENDING",
      },
    });

    // 5. Initialize Paystack Transaction
    const paystackRes = await initializePaystackTransaction({
      email: admin.email,
      amount: yearlyPrice,
      reference,
      callbackUrl,
      metadata: {
        associationId: association.id,
        associationName: association.name,
        adminId: admin.id,
        adminName: admin.fullName,
        plan: "YEARLY",
        amount: yearlyPrice,
      },
    });

    if (!paystackRes.success) {
      return NextResponse.json(
        { error: paystackRes.error || "Failed to initialize payment gateway" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      authorizationUrl: paystackRes.authorizationUrl,
      reference,
      amount: yearlyPrice,
      isMock: paystackRes.isMock,
    });
  } catch (err: any) {
    console.error("Paystack Init API Error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
