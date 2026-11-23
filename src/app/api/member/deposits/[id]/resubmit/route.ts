import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateTxnRef, calculatePlatformFee } from "@/lib/utils";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser(req);
    if (!user || !user.associationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const originalDeposit = await prisma.paymentSubmission.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!originalDeposit) {
      return NextResponse.json({ error: "Deposit not found" }, { status: 404 });
    }

    if (originalDeposit.memberId !== user.id) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    if (originalDeposit.status !== "REJECTED") {
      return NextResponse.json(
        { error: "Only rejected deposits can be resubmitted." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const {
      categoryId,
      amount,
      paymentDate,
      paymentMethod,
      externalRef,
      receiptUrl,
      description,
    } = body;

    const depositAmount = parseFloat(amount || originalDeposit.amount.toString());
    const targetCategoryId = categoryId || originalDeposit.categoryId;

    const association = await prisma.association.findUnique({
      where: { id: user.associationId },
    });

    if (!association) {
      return NextResponse.json({ error: "Association not found" }, { status: 404 });
    }

    const newTxnRef = generateTxnRef();
    const date = paymentDate ? new Date(paymentDate) : originalDeposit.paymentDate;

    // Direct atomic insert — avoids interactive transaction timeouts
    const newSubmission = await prisma.paymentSubmission.create({
      data: {
        transactionRef: newTxnRef,
        associationId: user.associationId!,
        memberId: user.id,
        categoryId: targetCategoryId,
        amount: depositAmount,
        platformFee: 0,
        totalAmount: depositAmount,
        paymentDate: date,
        paymentMethod: paymentMethod || originalDeposit.paymentMethod,
        externalRef: externalRef || null,
        receiptUrl: receiptUrl || originalDeposit.receiptUrl,
        description:
          description ||
          `Resubmitted for rejected reference ${originalDeposit.transactionRef}`,
        status: "PENDING",
        isResubmission: true,
        originalDepositId: originalDeposit.id,
      },
      include: { category: true },
    });

    // Notifications and audit log run OUTSIDE (non-blocking, best-effort)
    try {
      const admins = await prisma.user.findMany({
        where: {
          associationId: user.associationId!,
          role: "ADMIN",
          status: "ACTIVE",
        },
      });

      await Promise.all([
        ...admins.map((admin: any) =>
          prisma.notification.create({
            data: {
              userId: admin.id,
              associationId: user.associationId,
              title: "Deposit Resubmitted",
              message: `${user.fullName} resubmitted a corrected deposit (Ref: ${newTxnRef}, original: ${originalDeposit.transactionRef}).`,
              type: "DEPOSIT_SUBMITTED",
              link: "/admin/deposits",
            },
          })
        ),
        prisma.auditLog.create({
          data: {
            userId: user.id,
            associationId: user.associationId,
            action: "DEPOSIT_RESUBMITTED",
            details: JSON.stringify({
              originalDepositId: originalDeposit.id,
              originalRef: originalDeposit.transactionRef,
              newDepositId: newSubmission.id,
              newRef: newTxnRef,
              amount: depositAmount,
            }),
          },
        }),
      ]);
    } catch (notifyErr) {
      console.error("Post-resubmit notification/audit error:", notifyErr);
    }

    return NextResponse.json({
      success: true,
      deposit: newSubmission,
      message: "Corrected deposit resubmitted successfully for review.",
    });
  } catch (err: any) {
    console.error("Resubmit deposit error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to resubmit deposit" },
      { status: 500 }
    );
  }
}
