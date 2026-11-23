import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || user.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");
    const associationId = searchParams.get("associationId");
    const search = searchParams.get("search");

    const where: any = {};
    if (action && action !== "ALL") {
      where.action = action;
    }
    if (associationId && associationId !== "ALL") {
      where.associationId = associationId;
    }
    if (search) {
      where.OR = [
        { action: { contains: search, mode: "insensitive" } },
        { details: { contains: search, mode: "insensitive" } },
        { user: { fullName: { contains: search, mode: "insensitive" } } },
        { user: { email: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [auditLogs, loginActivities] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          user: { select: { id: true, fullName: true, email: true, role: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.loginActivity.findMany({
        include: {
          user: { select: { fullName: true, role: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

    return NextResponse.json({ auditLogs, loginActivities });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load activity logs" },
      { status: 500 }
    );
  }
}
