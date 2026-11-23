import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateDeductionRef } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || (user.role !== "ADMIN" && user.role !== "SUPERADMIN") || !user.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const memberId = searchParams.get("memberId");

    const where: any = {
      associationId: user.associationId,
    };
    if (memberId && memberId !== "ALL") {
      where.memberId = memberId;
    }

    const deductions = await prisma.deduction.findMany({
      where,
      include: {
        member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
        recordedBy: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { date: "desc" },
    });

    return NextResponse.json({ deductions });
  } catch (err: any) {
    console.error("Deductions fetch error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to load deductions" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getSessionUser(req);
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "SUPERADMIN") || !admin.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const {
      memberId,
      category,
      amount,
      date,
      description,
      deductionType = "MEMBER_BALANCE",
      documentUrl,
    } = await req.json();

    const deductionAmount = parseFloat(amount);
    if (!memberId || isNaN(deductionAmount) || deductionAmount <= 0) {
      return NextResponse.json(
        { error: "Member selection and a valid positive amount are required." },
        { status: 400 }
      );
    }

    if (!description || !description.trim()) {
      return NextResponse.json(
        { error: "A clear description/reason for the deduction is required." },
        { status: 400 }
      );
    }

    const member = await prisma.user.findUnique({
      where: { id: memberId },
    });

    if (!member || member.associationId !== admin.associationId) {
      return NextResponse.json({ error: "Member not found in this association" }, { status: 404 });
    }

    const reference = generateDeductionRef();
    const deductionDate = date ? new Date(date) : new Date();

    const deduction = await prisma.$transaction(async (tx: any) => {
      // 1. Create deduction record
      const newDeduction = await tx.deduction.create({
        data: {
          reference,
          associationId: admin.associationId!,
          memberId: member.id,
          category: category || "Agreed Adjustment",
          amount: deductionAmount,
          date: deductionDate,
          description: description.trim(),
          deductionType,
          documentUrl: documentUrl || null,
          recordedByUserId: admin.id,
        },
        include: {
          member: true,
          recordedBy: true,
        },
      });

      // 2. Create entry in Financial Ledger (Debit)
      await tx.financialLedger.create({
        data: {
          reference: `LEDGER-${reference}`,
          associationId: admin.associationId!,
          memberId: member.id,
          entryType: "DEBIT_DEDUCTION",
          amount: deductionAmount,
          description: `Deduction for ${member.fullName}: ${description.trim()} (Ref: ${reference})`,
          sourceDeductionId: newDeduction.id,
        },
      });

      // 3. Notify the member in-app
      await tx.notification.create({
        data: {
          userId: member.id,
          associationId: admin.associationId,
          title: "Deduction Recorded",
          message: `An administrative deduction of ₦${deductionAmount.toLocaleString()} has been recorded (${description.trim()}). Ref: ${reference}`,
          type: "DEDUCTION",
          link: "/member/history",
        },
      });

      // 4. Create Audit Log
      await tx.auditLog.create({
        data: {
          userId: admin.id,
          associationId: admin.associationId,
          action: "DEDUCTION_RECORDED",
          details: JSON.stringify({
            reference,
            memberId: member.id,
            memberName: member.fullName,
            amount: deductionAmount,
            category: newDeduction.category,
            deductionType,
            description: description.trim(),
          }),
        },
      });

      return newDeduction;
    });

    return NextResponse.json({
      success: true,
      deduction,
      message: "Deduction recorded successfully with unique reference " + reference,
    });
  } catch (err: any) {
    console.error("Record deduction error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to record deduction" },
      { status: 500 }
    );
  }
}
