import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateTxnRef, calculatePlatformFee } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || !user.associationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const categoryId = searchParams.get("categoryId");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const skip = (page - 1) * limit;

    const where: any = {
      memberId: user.id,
      associationId: user.associationId,
    };

    if (status && status !== "ALL") {
      where.status = status;
    }
    if (categoryId && categoryId !== "ALL") {
      where.categoryId = categoryId;
    }
    if (search) {
      where.OR = [
        { transactionRef: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const [total, deposits] = await Promise.all([
      prisma.paymentSubmission.count({ where }),
      prisma.paymentSubmission.findMany({
        where,
        include: {
          category: true,
          reviewedBy: {
            select: { fullName: true, email: true },
          },
        },
        orderBy: { paymentDate: "desc" },
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      deposits,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err: any) {
    console.error("Deposits fetch error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch deposits" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || !user.associationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

    const depositAmount = parseFloat(amount);
    if (isNaN(depositAmount) || depositAmount <= 0) {
      return NextResponse.json(
        { error: "Please enter a valid contribution amount greater than 0" },
        { status: 400 }
      );
    }

    if (!categoryId) {
      return NextResponse.json(
        { error: "Contribution category is required" },
        { status: 400 }
      );
    }

    // Fetch Association settings for platform fee
    const association = await prisma.association.findUnique({
      where: { id: user.associationId },
    });

    if (!association) {
      return NextResponse.json(
        { error: "Association not found" },
        { status: 404 }
      );
    }

    const transactionRef = generateTxnRef();
    const date = paymentDate ? new Date(paymentDate) : new Date();

    // Direct atomic insert — avoids interactive transaction timeouts
    const deposit = await prisma.paymentSubmission.create({
      data: {
        transactionRef,
        associationId: user.associationId!,
        memberId: user.id,
        categoryId,
        amount: depositAmount,
        platformFee: 0,
        totalAmount: depositAmount,
        paymentDate: date,
        paymentMethod: paymentMethod || "BANK_TRANSFER",
        externalRef: externalRef || null,
        receiptUrl: receiptUrl || null,
        description: description || null,
        status: "PENDING",
      },
      include: {
        category: true,
      },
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
        // Notify all admins in parallel
        ...admins.map((admin: any) =>
          prisma.notification.create({
            data: {
              userId: admin.id,
              associationId: user.associationId,
              title: "New Deposit Submission",
              message: `${user.fullName} submitted a deposit of ₦${depositAmount.toLocaleString()} for ${deposit.category.name} (Ref: ${transactionRef})`,
              type: "DEPOSIT_SUBMITTED",
              link: "/admin/deposits",
            },
          })
        ),
        // Member confirmation notification
        prisma.notification.create({
          data: {
            userId: user.id,
            associationId: user.associationId,
            title: "Deposit Submitted Successfully",
            message: `Your deposit of ₦${depositAmount.toLocaleString()} (Ref: ${transactionRef}) has been submitted and is pending administrator verification.`,
            type: "DEPOSIT_SUBMITTED",
          },
        }),
        // Audit Log
        prisma.auditLog.create({
          data: {
            userId: user.id,
            associationId: user.associationId,
            action: "DEPOSIT_SUBMITTED",
            details: JSON.stringify({
              transactionRef,
              amount: depositAmount,
              categoryId,
            }),
          },
        }),
      ]);
    } catch (notifyErr) {
      // Non-critical: deposit is already saved; log but don't fail the response
      console.error("Post-deposit notification/audit error:", notifyErr);
    }

    return NextResponse.json({
      success: true,
      deposit,
      message: "Deposit submitted successfully. Status is Pending verification.",
    });
  } catch (err: any) {
    console.error("Deposit submission error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to submit deposit" },
      { status: 500 }
    );
  }
}
