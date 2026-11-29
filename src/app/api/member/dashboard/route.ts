import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || !user.associationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const associationId = user.associationId;

    // Fetch Association Details & Settings
    const association = await prisma.association.findUnique({
      where: { id: associationId },
      include: {
        categories: {
          where: { isActive: true },
          orderBy: { name: "asc" },
        },
      },
    });

    if (!association) {
      return NextResponse.json({ error: "Association not found" }, { status: 404 });
    }

    // 1. My Total Contributions (Only ADMIN-APPROVED deposits count)
    const myApproved = await prisma.paymentSubmission.aggregate({
      where: {
        memberId: user.id,
        associationId,
        status: "APPROVED",
      },
      _sum: { amount: true },
      _count: { id: true },
    });
    const myTotalContributions = myApproved._sum.amount || 0;

    // 2. Total Group Contributions (All approved deposits in association)
    const groupApproved = await prisma.paymentSubmission.aggregate({
      where: {
        associationId,
        status: "APPROVED",
      },
      _sum: { amount: true },
      _count: { id: true },
    });
    const totalGroupContributions = groupApproved._sum.amount || 0;

    // 3. My Pending Contributions (Awaiting admin approval)
    const myPending = await prisma.paymentSubmission.aggregate({
      where: {
        memberId: user.id,
        associationId,
        status: "PENDING",
      },
      _sum: { amount: true },
      _count: { id: true },
    });
    const myPendingContributions = myPending._sum.amount || 0;

    // 4. My Total Deductions (Total deductions recorded against member)
    const memberDeductions = await prisma.deduction.aggregate({
      where: {
        memberId: user.id,
        associationId,
      },
      _sum: { amount: true },
      _count: { id: true },
    });
    const myTotalDeductions = memberDeductions._sum.amount || 0;
    const netBalance = Math.max(0, myTotalContributions - myTotalDeductions);

    // Calendar & Deposits Data: All member deposits for interactive calendar
    const memberDeposits = await prisma.paymentSubmission.findMany({
      where: {
        memberId: user.id,
        associationId,
      },
      include: {
        category: true,
      },
      orderBy: { paymentDate: "desc" },
    });

    // Recent announcements
    const announcements = await prisma.announcement.findMany({
      where: { associationId },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    // Unread notifications count
    const unreadNotifications = await prisma.notification.count({
      where: {
        userId: user.id,
        read: false,
      },
    });

    return NextResponse.json({
      association: {
        id: association.id,
        name: association.name,
        code: association.code,
        currencySymbol: association.currencySymbol,
        platformFeePercent: association.platformFeePercent,
        platformFeeFixed: association.platformFeeFixed,
        categories: association.categories,
        bankName: (association as any).bankName || null,
        accountName: (association as any).accountName || null,
        accountNumber: (association as any).accountNumber || null,
        bankNote: (association as any).bankNote || null,
      },
      overview: {
        myTotalContributions,
        totalGroupContributions,
        myPendingContributions,
        pendingCount: myPending._count.id,
        myTotalDeductions,
        netBalance,
        approvedCount: myApproved._count.id,
      },
      calendarDeposits: memberDeposits.map((d: any) => ({
        id: d.id,
        transactionRef: d.transactionRef,
        amount: d.amount,
        platformFee: d.platformFee,
        totalAmount: d.totalAmount,
        paymentDate: d.paymentDate,
        status: d.status,
        categoryName: d.category.name,
        paymentMethod: d.paymentMethod,
        reviewNotes: d.reviewNotes,
        receiptUrl: d.receiptUrl,
      })),
      announcements,
      unreadNotifications,
    });
  } catch (err: any) {
    console.error("Member dashboard error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to load dashboard data" },
      { status: 500 }
    );
  }
}
