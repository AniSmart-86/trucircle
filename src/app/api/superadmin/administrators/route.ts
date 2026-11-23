import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || user.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const admins = await prisma.user.findMany({
      where: { role: "ADMIN" },
      include: {
        association: { select: { id: true, name: true, code: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ administrators: admins });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load administrators" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || user.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { id, action, reason } = await req.json(); // action: "SUSPEND" | "REACTIVATE" | "REVOKE_SESSIONS"

    const admin = await prisma.user.findUnique({ where: { id } });
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Administrator not found" }, { status: 404 });
    }

    if (action === "SUSPEND") {
      await prisma.$transaction(async (tx: any) => {
        await tx.user.update({
          where: { id },
          data: {
            status: "SUSPENDED",
            suspensionReason: reason || "Suspended by Superadmin",
            suspendedAt: new Date(),
          },
        });
        await tx.session.updateMany({
          where: { userId: id, isRevoked: false },
          data: { isRevoked: true },
        });
        await tx.auditLog.create({
          data: {
            userId: user.id,
            associationId: admin.associationId,
            action: "ADMIN_SUSPENDED",
            details: JSON.stringify({ adminEmail: admin.email, reason }),
          },
        });
      });
      return NextResponse.json({ success: true, message: `Administrator ${admin.fullName} suspended and sessions revoked.` });
    } else if (action === "REACTIVATE") {
      await prisma.user.update({
        where: { id },
        data: { status: "ACTIVE", suspensionReason: null, suspendedAt: null },
      });
      return NextResponse.json({ success: true, message: `Administrator ${admin.fullName} reactivated.` });
    } else if (action === "REVOKE_SESSIONS") {
      await prisma.session.updateMany({
        where: { userId: id, isRevoked: false },
        data: { isRevoked: true },
      });
      return NextResponse.json({ success: true, message: `All active sessions for ${admin.fullName} revoked.` });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update administrator" },
      { status: 500 }
    );
  }
}
