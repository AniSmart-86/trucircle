import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getSessionUser(req);
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "SUPERADMIN") || !admin.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { id } = await params;
    const { action, reason } = await req.json(); // action: "SUSPEND" | "REACTIVATE"

    const member = await prisma.user.findUnique({
      where: { id },
    });

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    if (member.associationId !== admin.associationId && admin.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied to this member" }, { status: 403 });
    }

    if (member.role === "SUPERADMIN") {
      return NextResponse.json({ error: "Cannot modify Superadmin account" }, { status: 403 });
    }

    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";

    if (action === "SUSPEND") {
      if (!reason || !reason.trim()) {
        return NextResponse.json(
          { error: "A suspension reason is required." },
          { status: 400 }
        );
      }

      await prisma.$transaction(async (tx: any) => {
        // Update member status
        await tx.user.update({
          where: { id: member.id },
          data: {
            status: "SUSPENDED",
            suspensionReason: reason.trim(),
            suspendedAt: new Date(),
          },
        });

        // Revoke all active sessions for this member
        await tx.session.updateMany({
          where: { userId: member.id, isRevoked: false },
          data: { isRevoked: true },
        });

        // Audit Log
        await tx.auditLog.create({
          data: {
            userId: admin.id,
            associationId: admin.associationId,
            action: "MEMBER_SUSPENDED",
            details: JSON.stringify({
              memberId: member.id,
              memberName: member.fullName,
              memberEmail: member.email,
              reason: reason.trim(),
              suspendedBy: admin.fullName,
            }),
            ipAddress: ip,
          },
        });
      });

      return NextResponse.json({
        success: true,
        message: `${member.fullName} has been suspended and their active sessions revoked. Financial history remains preserved.`,
      });
    } else if (action === "REACTIVATE") {
      await prisma.$transaction(async (tx: any) => {
        await tx.user.update({
          where: { id: member.id },
          data: {
            status: "ACTIVE",
            suspensionReason: null,
            suspendedAt: null,
          },
        });

        await tx.auditLog.create({
          data: {
            userId: admin.id,
            associationId: admin.associationId,
            action: "MEMBER_REACTIVATED",
            details: JSON.stringify({
              memberId: member.id,
              memberName: member.fullName,
              reactivatedBy: admin.fullName,
            }),
            ipAddress: ip,
          },
        });

        await tx.notification.create({
          data: {
            userId: member.id,
            associationId: admin.associationId,
            title: "Account Reactivated",
            message: "Your member account has been reactivated by the administrator. You can now log in and continue your activities.",
            type: "SYSTEM",
          },
        });
      });

      return NextResponse.json({
        success: true,
        message: `${member.fullName}'s account has been successfully reactivated.`,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    console.error("Member suspend error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to update member status" },
      { status: 500 }
    );
  }
}
