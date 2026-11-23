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
    const { searchParams } = new URL(req.url);
    const selectedYear = parseInt(searchParams.get("year") || new Date().getFullYear().toString(), 10);
    const selectedMonth = searchParams.get("month") ? parseInt(searchParams.get("month")!, 10) : null;

    const startOfYear = new Date(selectedYear, 0, 1);
    const endOfYear = new Date(selectedYear, 11, 31, 23, 59, 59);

    // 1. All Approved Deposits this year
    const approvedDepositsYear = await prisma.paymentSubmission.findMany({
      where: {
        associationId,
        status: "APPROVED",
        paymentDate: { gte: startOfYear, lte: endOfYear },
      },
      include: {
        member: { select: { id: true, fullName: true, email: true, avatarUrl: true } },
        category: true,
      },
      orderBy: { paymentDate: "asc" },
    });

    // 2. All Deductions this year
    const deductionsYear = await prisma.deduction.findMany({
      where: {
        associationId,
        date: { gte: startOfYear, lte: endOfYear },
      },
      include: {
        member: { select: { id: true, fullName: true } },
      },
      orderBy: { date: "asc" },
    });

    // 3. Meeting fees
    const meetingAttendances = await prisma.meetingAttendance.findMany({
      where: {
        meeting: {
          associationId,
          meetingDate: { gte: startOfYear, lte: endOfYear },
        },
        feePaid: true,
      },
      include: { meeting: true },
    });
    const totalMeetingFees = meetingAttendances.reduce((sum: number, ma: any) => sum + (ma.meeting.meetingFee || 0), 0);

    // Cumulative stats
    const totalApprovedContributions = approvedDepositsYear.reduce((sum: number, d: any) => sum + d.amount, 0);
    const totalPlatformFees = approvedDepositsYear.reduce((sum: number, d: any) => sum + d.platformFee, 0);
    const totalDeductions = deductionsYear.reduce((sum: number, d: any) => sum + d.amount, 0);
    const openingBalance = 0; // Configurable or from prior year
    const closingBalance = openingBalance + totalApprovedContributions + totalMeetingFees - totalDeductions;

    // Monthly breakdown
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlySummary = monthNames.map((name, index) => {
      const depositsInMonth = approvedDepositsYear.filter(
        (d: any) => new Date(d.paymentDate).getMonth() === index
      );
      const deductionsInMonth = deductionsYear.filter(
        (d: any) => new Date(d.date).getMonth() === index
      );

      const uniqueContributors = new Set(depositsInMonth.map((d: any) => d.memberId)).size;
      const contributionsAmount = depositsInMonth.reduce((sum: number, d: any) => sum + d.amount, 0);
      const deductionsAmount = deductionsInMonth.reduce((sum: number, d: any) => sum + d.amount, 0);

      return {
        month: name,
        monthIndex: index + 1,
        contributions: contributionsAmount,
        deductions: deductionsAmount,
        netFlow: contributionsAmount - deductionsAmount,
        contributorsCount: uniqueContributors,
        depositsCount: depositsInMonth.length,
      };
    });

    // Category Breakdown
    const categoryTotals: Record<string, { name: string; amount: number; count: number }> = {};
    for (const d of approvedDepositsYear) {
      if (!categoryTotals[d.categoryId]) {
        categoryTotals[d.categoryId] = { name: d.category.name, amount: 0, count: 0 };
      }
      categoryTotals[d.categoryId].amount += d.amount;
      categoryTotals[d.categoryId].count += 1;
    }

    // Monthly Contributor Report for selected month
    let monthlyContributors: any[] = [];
    if (selectedMonth !== null) {
      const depositsInMonth = approvedDepositsYear.filter(
        (d: any) => new Date(d.paymentDate).getMonth() === selectedMonth - 1
      );

      const map: Record<string, {
        memberId: string;
        memberName: string;
        email: string;
        totalContributed: number;
        depositsCount: number;
        categories: string[];
        lastPaymentDate: Date;
      }> = {};

      for (const d of depositsInMonth) {
        if (!map[d.memberId]) {
          map[d.memberId] = {
            memberId: d.memberId,
            memberName: d.member.fullName,
            email: d.member.email,
            totalContributed: 0,
            depositsCount: 0,
            categories: [],
            lastPaymentDate: d.paymentDate,
          };
        }
        map[d.memberId].totalContributed += d.amount;
        map[d.memberId].depositsCount += 1;
        if (!map[d.memberId].categories.includes(d.category.name)) {
          map[d.memberId].categories.push(d.category.name);
        }
        if (new Date(d.paymentDate) > new Date(map[d.memberId].lastPaymentDate)) {
          map[d.memberId].lastPaymentDate = d.paymentDate;
        }
      }

      monthlyContributors = Object.values(map).sort((a, b) => b.totalContributed - a.totalContributed);
    }

    // Members who have not contributed at all this year
    const allMembers = await prisma.user.findMany({
      where: { associationId, role: "MEMBER", status: "ACTIVE" },
      select: { id: true, fullName: true, email: true, phone: true, createdAt: true },
    });
    const contributorMemberIds = new Set(approvedDepositsYear.map((d: any) => d.memberId));
    const nonContributingMembers = allMembers.filter((m: any) => !contributorMemberIds.has(m.id));

    // Pending & Rejected members
    const [pendingMembers, rejectedMembers] = await Promise.all([
      prisma.paymentSubmission.findMany({
        where: { associationId, status: "PENDING" },
        include: { member: { select: { id: true, fullName: true, email: true } }, category: true },
        take: 10,
      }),
      prisma.paymentSubmission.findMany({
        where: { associationId, status: "REJECTED" },
        include: { member: { select: { id: true, fullName: true, email: true } }, category: true },
        take: 10,
      }),
    ]);

    return NextResponse.json({
      financialStatement: {
        year: selectedYear,
        openingBalance,
        approvedContributions: totalApprovedContributions,
        meetingFees: totalMeetingFees,
        deductionsAndExpenses: totalDeductions,
        platformFees: totalPlatformFees,
        closingBalance,
      },
      monthlySummary,
      categoryTotals: Object.values(categoryTotals),
      monthlyContributors,
      nonContributingMembers,
      pendingMembers,
      rejectedMembers,
    });
  } catch (err: any) {
    console.error("Financial reports error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to generate financial reports" },
      { status: 500 }
    );
  }
}
