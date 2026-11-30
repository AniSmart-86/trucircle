import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyPaystackTransaction } from "@/lib/paystack";
import { sendEmail, generateSubscriptionConfirmationEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const admin = await getSessionUser(req);
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "SUPERADMIN") || !admin.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { reference } = await req.json();
    if (!reference) {
      return NextResponse.json({ error: "Transaction reference is required" }, { status: 400 });
    }

    // Find the pending payment
    const payment = await prisma.subscriptionPayment.findUnique({
      where: { reference },
    });

    if (!payment) {
      return NextResponse.json({ error: "Payment reference not found" }, { status: 404 });
    }

    if (payment.associationId !== admin.associationId) {
      return NextResponse.json({ error: "Payment does not belong to your association" }, { status: 403 });
    }

    if (payment.status === "SUCCESS") {
      return NextResponse.json({
        success: true,
        message: "Subscription is already active.",
        alreadyProcessed: true,
      });
    }

    // Verify with Paystack API
    const verifyResult = await verifyPaystackTransaction(reference);

    if (!verifyResult.success || verifyResult.status !== "success") {
      await prisma.subscriptionPayment.update({
        where: { reference },
        data: { status: "FAILED" },
      });
      return NextResponse.json(
        { error: verifyResult.error || "Payment verification failed" },
        { status: 400 }
      );
    }

    // Find or create default SubscriptionPlan for Yearly
    let plan = await prisma.subscriptionPlan.findFirst({
      where: { name: { contains: "Yearly", mode: "insensitive" } },
    });

    if (!plan) {
      plan = await prisma.subscriptionPlan.create({
        data: {
          name: "Yearly Unlimited",
          monthlyPrice: 500,
          annualPrice: 6000,
          maxMembers: 99999,
          storageLimitMb: 50000,
          features: JSON.stringify(["Unlimited members", "Daily & Monthly contributions", "Excel export", "Financial reports"]),
        },
      });
    }

    const periodStart = new Date();
    const periodEnd = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year from now

    // Run in transaction: update payment, update/create subscription, update association maxMembers
    await prisma.$transaction(async (tx: any) => {
      // 1. Update Payment
      await tx.subscriptionPayment.update({
        where: { reference },
        data: {
          status: "SUCCESS",
          paidAt: verifyResult.paidAt || new Date(),
          periodStart,
          periodEnd,
          channel: verifyResult.channel || "paystack",
          paystackRef: reference,
        },
      });

  
    
        await tx.subscription.create({
          data: {
            associationId: admin.associationId!,
            planId: plan!.id,
            status: "ACTIVE",
            billingCycle: "YEARLY",
            currentPeriodStart: periodStart,
            currentPeriodEnd: periodEnd,
          },
        });
      

      // 3. Update Association maxMembers to unlimited (e.g. 99999)
      await tx.association.update({
        where: { id: admin.associationId! },
        data: {
          maxMembers: 99999,
        },
      });

      // 4. Log Audit Trail
      await tx.auditLog.create({
        data: {
          userId: admin.id,
          associationId: admin.associationId!,
          action: "SUBSCRIPTION_ACTIVATED",
          details: JSON.stringify({
            reference,
            amount: payment.amount,
            validUntil: periodEnd.toISOString(),
          }),
        },
      });
    });

    const emailHtml = generateSubscriptionConfirmationEmail(
      admin.fullName,
      admin.associationName || "Your association",
      plan!.name,
      payment.amount,
      payment.currency,
      reference,
      periodStart,
      periodEnd,
      verifyResult.channel || "Paystack"
    );

    const emailResult = await sendEmail({
      to: admin.email,
      subject: `Subscription confirmed - ${plan!.name}`,
      html: emailHtml,
    });

    if (!emailResult.success) {
      console.error(
        "[Subscription Email] Confirmation email could not be sent:",
        emailResult.error
      );
    }

    return NextResponse.json({
      success: true,
      message: "Yearly Subscription activated successfully! You can now invite unlimited members.",
      periodEnd,
    });
  } catch (err: any) {
    console.error("Paystack Verify API Error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to verify transaction" },
      { status: 500 }
    );
  }
}
