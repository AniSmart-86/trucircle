import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getSessionUser(req);
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "SUPERADMIN") || !admin.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { id } = await params;
    const { action, notes } = await req.json(); // action: "APPROVE" | "REJECT"

    if (!action || (action !== "APPROVE" && action !== "REJECT")) {
      return NextResponse.json(
        { error: "Invalid action. Must be APPROVE or REJECT." },
        { status: 400 }
      );
    }

    if (action === "REJECT" && (!notes || !notes.trim())) {
      return NextResponse.json(
        { error: "Rejection reason is required when rejecting a deposit." },
        { status: 400 }
      );
    }

    // Fetch existing deposit
    const deposit = await prisma.paymentSubmission.findUnique({
      where: { id },
      include: {
        category: true,
        member: true,
        association: true,
      },
    });

    if (!deposit) {
      return NextResponse.json({ error: "Deposit not found" }, { status: 404 });
    }

    if (deposit.associationId !== admin.associationId && admin.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied to this association's deposit" }, { status: 403 });
    }

    // Prevent approving twice
    if (action === "APPROVE" && deposit.status === "APPROVED") {
      return NextResponse.json(
        { error: "This deposit has already been approved." },
        { status: 400 }
      );
    }

    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const reviewedAt = new Date();

    // Only the status update + ledger entry stay inside the transaction (atomic core)
    const updatedDeposit = await prisma.$transaction(async (tx: any) => {
      if (action === "APPROVE") {
        // 1. Update deposit status to APPROVED
        const approved = await tx.paymentSubmission.update({
          where: { id: deposit.id },
          data: {
            status: "APPROVED",
            reviewedByUserId: admin.id,
            reviewedAt,
            reviewNotes: notes?.trim() || null,
          },
          include: { category: true, member: true },
        });

        // 2. Create Financial Ledger Entry (Credit)
        await tx.financialLedger.create({
          data: {
            reference: `LEDGER-${deposit.transactionRef}`,
            associationId: deposit.associationId,
            memberId: deposit.memberId,
            entryType: "CREDIT_CONTRIBUTION",
            amount: deposit.amount,
            description: `Contribution for ${deposit.category.name} from ${deposit.member.fullName} (Ref: ${deposit.transactionRef})`,
            sourceDepositId: deposit.id,
          },
        });

        // 3. Record Platform Transaction for fee tracking (only if fee > 0)
        if (deposit.platformFee > 0) {
          await tx.platformTransaction.create({
            data: {
              associationId: deposit.associationId,
              depositId: deposit.id,
              amount: deposit.platformFee,
              feeType: "PLATFORM_TRANSACTION_FEE",
              status: "COLLECTED",
            },
          });
        }

        return approved;
      } else {
        // REJECT — update status only
        return await tx.paymentSubmission.update({
          where: { id: deposit.id },
          data: {
            status: "REJECTED",
            reviewedByUserId: admin.id,
            reviewedAt,
            reviewNotes: notes.trim(),
          },
          include: { category: true, member: true },
        });
      }
    });

    // Notifications and audit log run OUTSIDE the transaction (non-blocking, best-effort)
    try {
      if (action === "APPROVE") {
        await Promise.all([
          prisma.notification.create({
            data: {
              userId: deposit.memberId,
              associationId: deposit.associationId,
              title: "Deposit Approved! 🎉",
              message: `Your deposit of ₦${deposit.amount.toLocaleString()} for ${deposit.category.name} (Ref: ${deposit.transactionRef}) has been approved by ${admin.fullName}.${notes ? ` Note: "${notes}"` : ""}`,
              type: "DEPOSIT_APPROVED",
              link: "/member/history",
            },
          }),
          prisma.auditLog.create({
            data: {
              userId: admin.id,
              associationId: deposit.associationId,
              action: "DEPOSIT_APPROVED",
              details: JSON.stringify({
                depositId: deposit.id,
                transactionRef: deposit.transactionRef,
                amount: deposit.amount,
                memberId: deposit.memberId,
                memberName: deposit.member.fullName,
                approvedBy: admin.fullName,
                notes: notes || null,
              }),
              ipAddress: ip,
            },
          }),
        ]);
      } else {
        await Promise.all([
          prisma.notification.create({
            data: {
              userId: deposit.memberId,
              associationId: deposit.associationId,
              title: "Deposit Rejected ⚠️",
              message: `Your deposit of ₦${deposit.amount.toLocaleString()} for ${deposit.category.name} (Ref: ${deposit.transactionRef}) was rejected. Reason: "${notes.trim()}". You can review and resubmit in your History tab.`,
              type: "DEPOSIT_REJECTED",
              link: "/member/history",
            },
          }),
          prisma.auditLog.create({
            data: {
              userId: admin.id,
              associationId: deposit.associationId,
              action: "DEPOSIT_REJECTED",
              details: JSON.stringify({
                depositId: deposit.id,
                transactionRef: deposit.transactionRef,
                amount: deposit.amount,
                memberId: deposit.memberId,
                memberName: deposit.member.fullName,
                rejectedBy: admin.fullName,
                rejectionReason: notes.trim(),
              }),
              ipAddress: ip,
            },
          }),
        ]);
      }
    } catch (notifyErr) {
      console.error("Post-review notification/audit error:", notifyErr);
    }

    return NextResponse.json({
      success: true,
      deposit: updatedDeposit,
      message:
        action === "APPROVE"
          ? "Deposit approved successfully and recorded in financial ledger."
          : "Deposit rejected with notes saved.",
    });
  } catch (err: any) {
    console.error("Deposit review error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to process review" },
      { status: 500 }
    );
  }
}
