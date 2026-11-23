import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || user.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied. Superadmin privileges required." }, { status: 403 });
    }

    const [
      totalAssociations,
      totalAdmins,
      totalMembers,
      totalActiveUsers,
      totalSuspendedUsers,
      platformTxnsAgg,
      totalDepositsCount,
    ] = await Promise.all([
      prisma.association.count(),
      prisma.user.count({ where: { role: "ADMIN" } }),
      prisma.user.count({ where: { role: "MEMBER" } }),
      prisma.user.count({ where: { status: "ACTIVE" } }),
      prisma.user.count({ where: { status: "SUSPENDED" } }),
      prisma.platformTransaction.aggregate({
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.paymentSubmission.count(),
    ]);

    // Monthly platform growth (Associations registered per month over past 6 months)
    const associations = await prisma.association.findMany({
      select: { createdAt: true },
    });

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const currentYear = new Date().getFullYear();
    const monthlyGrowth = monthNames.map((name, idx) => {
      const count = associations.filter((a: any) => {
        const d = new Date(a.createdAt);
        return d.getFullYear() === currentYear && d.getMonth() === idx;
      }).length;
      return { month: name, count };
    });

    // Recent Associations
    const recentAssociations = await prisma.association.findMany({
      include: {
        users: { where: { role: "ADMIN" }, select: { fullName: true, email: true } },
        _count: { select: { users: { where: { role: "MEMBER" } }, deposits: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    return NextResponse.json({
      overview: {
        totalAssociations,
        totalAdmins,
        totalMembers,
        totalActiveUsers,
        totalSuspendedUsers,
        totalPlatformTransactions: platformTxnsAgg._count.id || 0,
        totalPlatformFeesGenerated: platformTxnsAgg._sum.amount || 0,
        totalDepositsCount,
      },
      monthlyGrowth,
      recentAssociations,
    });
  } catch (err: any) {
    console.error("Superadmin dashboard error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to load superadmin overview" },
      { status: 500 }
    );
  }
}
