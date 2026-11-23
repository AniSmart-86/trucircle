import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || !user.associationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const selectedYear = parseInt(searchParams.get("year") || new Date().getFullYear().toString(), 10);
    const selectedMonth = searchParams.get("month") ? parseInt(searchParams.get("month")!, 10) : null;
    const categoryId = searchParams.get("categoryId");

    const associationId = user.associationId;

    // Member Personal Stats
    const [approvedAgg, pendingCount, rejectedCount] = await Promise.all([
      prisma.paymentSubmission.aggregate({
        where: {
          memberId: user.id,
          associationId,
          status: "APPROVED",
        },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.paymentSubmission.count({
        where: {
          memberId: user.id,
          associationId,
          status: "PENDING",
        },
      }),
      prisma.paymentSubmission.count({
        where: {
          memberId: user.id,
          associationId,
          status: "REJECTED",
        },
      }),
    ]);

    // Member Monthly Trend for Selected Year
    const startOfYear = new Date(selectedYear, 0, 1);
    const endOfYear = new Date(selectedYear, 11, 31, 23, 59, 59);

    const memberApprovedDepositsYear = await prisma.paymentSubmission.findMany({
      where: {
        memberId: user.id,
        associationId,
        status: "APPROVED",
        paymentDate: {
          gte: startOfYear,
          lte: endOfYear,
        },
      },
      select: {
        amount: true,
        paymentDate: true,
      },
    });

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const personalMonthlyTrend = monthNames.map((name, index) => {
      const depositsInMonth = memberApprovedDepositsYear.filter(
        (d: any) => new Date(d.paymentDate).getMonth() === index
      );
      const totalAmount = depositsInMonth.reduce((sum: number, d: any) => sum + d.amount, 0);
      return {
        month: name,
        monthIndex: index + 1,
        amount: totalAmount,
        depositsCount: depositsInMonth.length,
      };
    });

    // Category Breakdown (Approved only)
    const categoryApproved = await prisma.paymentSubmission.groupBy({
      by: ["categoryId"],
      where: {
        memberId: user.id,
        associationId,
        status: "APPROVED",
      },
      _sum: { amount: true },
      _count: { id: true },
    });

    const categories = await prisma.contributionCategory.findMany({
      where: { associationId },
    });

    const categoryBreakdown = categoryApproved.map((item: any) => {
      const cat = categories.find((c: any) => c.id === item.categoryId);
      return {
        categoryId: item.categoryId,
        name: cat?.name || "Other",
        amount: item._sum.amount || 0,
        count: item._count.id,
      };
    });

    // Group Monthly Contribution Activity
    // Fetch all approved deposits for association in selected year
    const groupDepositWhere: any = {
      associationId,
      status: "APPROVED",
      paymentDate: {
        gte: startOfYear,
        lte: endOfYear,
      },
    };
    if (categoryId && categoryId !== "ALL") {
      groupDepositWhere.categoryId = categoryId;
    }

    const groupApprovedDeposits = await prisma.paymentSubmission.findMany({
      where: groupDepositWhere,
      select: {
        memberId: true,
        amount: true,
        paymentDate: true,
        member: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
          },
        },
      },
    });

    // Calculate group contributors count per month
    const groupMonthlyActivity = monthNames.map((name, index) => {
      const inMonth = groupApprovedDeposits.filter(
        (d: any) => new Date(d.paymentDate).getMonth() === index
      );
      // Unique members who contributed
      const uniqueMemberIds = new Set(inMonth.map((d: any) => d.memberId));
      const totalAmount = inMonth.reduce((sum: number, d: any) => sum + d.amount, 0);
      return {
        month: name,
        monthIndex: index + 1,
        contributorsCount: uniqueMemberIds.size,
        totalContributed: totalAmount,
      };
    });

    // If a month is selected (1-12), return detailed list of contributors for that month
    let monthlyContributorsList: any[] = [];
    if (selectedMonth !== null) {
      const depositsInSelectedMonth = groupApprovedDeposits.filter(
        (d: any) => new Date(d.paymentDate).getMonth() === selectedMonth - 1
      );

      const memberMap: Record<string, {
        memberId: string;
        fullName: string;
        avatarUrl: string | null;
        totalAmount: number;
        depositsCount: number;
        lastContributionDate: Date;
      }> = {};

      for (const d of depositsInSelectedMonth) {
        if (!memberMap[d.memberId]) {
          memberMap[d.memberId] = {
            memberId: d.memberId,
            fullName: d.member.fullName,
            avatarUrl: d.member.avatarUrl,
            totalAmount: 0,
            depositsCount: 0,
            lastContributionDate: d.paymentDate,
          };
        }
        memberMap[d.memberId].totalAmount += d.amount;
        memberMap[d.memberId].depositsCount += 1;
        if (new Date(d.paymentDate) > new Date(memberMap[d.memberId].lastContributionDate)) {
          memberMap[d.memberId].lastContributionDate = d.paymentDate;
        }
      }

      monthlyContributorsList = Object.values(memberMap).sort(
        (a, b) => b.totalAmount - a.totalAmount
      );
    }

    return NextResponse.json({
      personalStats: {
        totalContributed: approvedAgg._sum.amount || 0,
        approvedCount: approvedAgg._count.id || 0,
        pendingCount,
        rejectedCount,
        personalMonthlyTrend,
        categoryBreakdown,
      },
      groupStats: {
        year: selectedYear,
        groupMonthlyActivity,
        selectedMonth,
        monthlyContributorsList,
      },
      categories,
    });
  } catch (err: any) {
    console.error("Member analytics error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}
