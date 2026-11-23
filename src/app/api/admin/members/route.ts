import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || (user.role !== "ADMIN" && user.role !== "SUPERADMIN") || !user.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search");
    const status = searchParams.get("status");

    const where: any = {
      associationId: user.associationId,
      role: "MEMBER",
    };

    if (status && status !== "ALL") {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }

    const members = await prisma.user.findMany({
      where,
      include: {
        depositsSubmitted: {
          where: { status: "APPROVED" },
          select: { amount: true },
        },
        deductionsReceived: {
          select: { amount: true },
        },
        _count: {
          select: {
            depositsSubmitted: { where: { status: "APPROVED" } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const membersWithTotals = members.map((m: any) => {
      const totalContributions = m.depositsSubmitted.reduce((sum: number, d: any) => sum + d.amount, 0);
      const totalDeductions = m.deductionsReceived.reduce((sum: number, d: any) => sum + d.amount, 0);
      return {
        id: m.id,
        fullName: m.fullName,
        email: m.email,
        phone: m.phone,
        avatarUrl: m.avatarUrl,
        status: m.status,
        suspensionReason: m.suspensionReason,
        suspendedAt: m.suspendedAt,
        createdAt: m.createdAt,
        lastLoginAt: m.lastLoginAt,
        totalContributions,
        totalDeductions,
        netBalance: totalContributions - totalDeductions,
        approvedDepositsCount: m._count.depositsSubmitted,
      };
    });

    return NextResponse.json({ members: membersWithTotals });
  } catch (err: any) {
    console.error("Admin members error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to load members" },
      { status: 500 }
    );
  }
}
