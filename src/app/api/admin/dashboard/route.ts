import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || (user.role !== "ADMIN" && user.role !== "SUPERADMIN") || !user.associationId) {
      return NextResponse.json({ error: "Access denied. Administrator privileges required." }, { status: 403 });
    }

    const associationId = user.associationId;
    const { searchParams } = new URL(req.url);
    const dateRange = searchParams.get("dateRange") || "all_time";
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    let dateFilter: any = {};
    const now = new Date();

    if (dateRange === "this_month") {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      dateFilter = { gte: start, lte: end };
    } else if (dateRange === "last_month") {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
      dateFilter = { gte: start, lte: end };
    } else if (dateRange === "this_year") {
      const start = new Date(now.getFullYear(), 0, 1);
      const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
      dateFilter = { gte: start, lte: end };
    } else if (dateRange === "custom" && startDateParam && endDateParam) {
      dateFilter = {
        gte: new Date(startDateParam),
        lte: new Date(new Date(endDateParam).setHours(23, 59, 59)),
      };
    }

    const depositWhere: any = { associationId };
    if (Object.keys(dateFilter).length > 0) {
      depositWhere.paymentDate = dateFilter;
    }

    const deductionWhere: any = { associationId };
    if (Object.keys(dateFilter).length > 0) {
      deductionWhere.date = dateFilter;
    }

    // 1. Total Group Contributions (Approved deposits only)
    const approvedDepositsAgg = await prisma.paymentSubmission.aggregate({
      where: { ...depositWhere, status: "APPROVED" },
      _sum: { amount: true, platformFee: true },
      _count: { id: true },
    });

    // 2. Total Pending Deposits
    const pendingDepositsCount = await prisma.paymentSubmission.count({
      where: { ...depositWhere, status: "PENDING" },
    });

    // 3. Total Rejected Deposits
    const rejectedDepositsCount = await prisma.paymentSubmission.count({
      where: { ...depositWhere, status: "REJECTED" },
    });

    // 4. Total Members
    const totalMembers = await prisma.user.count({
      where: { associationId, role: "MEMBER" },
    });

    // 5. Total Deductions
    const deductionsAgg = await prisma.deduction.aggregate({
      where: deductionWhere,
      _sum: { amount: true },
      _count: { id: true },
    });

    // 6. Total Meeting Fees
    const meetingAttendances = await prisma.meetingAttendance.findMany({
      where: {
        meeting: { associationId },
        feePaid: true,
      },
      include: { meeting: true },
    });
    const totalMeetingFees = meetingAttendances.reduce((sum: number, ma: any) => sum + (ma.meeting.meetingFee || 0), 0);

    // Recent Pending Deposits (Verification Queue)
    const pendingDeposits = await prisma.paymentSubmission.findMany({
      where: { associationId, status: "PENDING" },
      include: {
        member: { select: { fullName: true, email: true, avatarUrl: true } },
        category: true,
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    });

    // Recent Announcements
    const announcements = await prisma.announcement.findMany({
      where: { associationId },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    // 7. Subscription Status
    const activeSub = await prisma.subscription.findFirst({
      where: {
        associationId,
        status: "ACTIVE",
        currentPeriodEnd: { gt: new Date() },
      },
    });

    return NextResponse.json({
      overview: {
        totalGroupContributions: approvedDepositsAgg._sum.amount || 0,
        totalPlatformFees: approvedDepositsAgg._sum.platformFee || 0,
        totalApprovedDeposits: approvedDepositsAgg._count.id || 0,
        totalPendingDeposits: pendingDepositsCount,
        totalRejectedDeposits: rejectedDepositsCount,
        totalMembers,
        isSubscribed: Boolean(activeSub),
        totalDeductions: deductionsAgg._sum.amount || 0,
        totalMeetingFees,
        netGroupFunds: (approvedDepositsAgg._sum.amount || 0) + totalMeetingFees - (deductionsAgg._sum.amount || 0),
      },
      pendingQueue: pendingDeposits,
      announcements,
      dateRange,
    });
  } catch (err: any) {
    console.error("Admin dashboard error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to load admin dashboard" },
      { status: 500 }
    );
  }
}
